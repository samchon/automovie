import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";
import { pchipSlopes } from "../movement/pchipSlopes";
import type { IRig } from "../performance/retainedRigs";
import type { IStanceKey } from "./IStanceKey";
import type { IStanceTask } from "./IStanceTask";
import type { prepareStanceFit } from "./prepareStanceFit";
import type { prepareStanceJoints } from "./prepareStanceJoints";

interface IPoint {
  readonly time: number;
  readonly values: readonly number[];
}

const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
const roll = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 });
export function prepareStanceSpan(
  rig: IRig, entry: ITravelPose["root"], model: ReturnType<typeof prepareStanceJoints>,
  fit: ReturnType<typeof prepareStanceFit>, rest: Sampling.IMinimumJerk,
  rejected?: (reason: string) => void,
) {
  const n = model.middle.length;
  const hips = rig.skeleton!.bones.find(
    (b) => b.bone === "hips" && !b.parent,
  )?.rest.translation;
  function pelvis(key: IStanceKey): Vector {
    const rotation = Q.multiply(
      entry.rotation,
      Q.multiply(yaw(key.yaw), Q.multiply(pitch(key.x[0]!), roll(key.x[1]!))),
    );
    return V.add(key.position, Q.rotateVector(rotation, hips!));
  }
  const offsets = new Map(
    rig.skeleton!.bones.map((b) => [b.bone, V.length(b.rest.translation)]),
  );
  const variables = new Map(
    model.links.map((link) => [
      link.bone,
      link.active.map((_, i) => link.from + i),
    ]),
  );
  function chain(
    site: string | NonNullable<IStanceTask["relative"]>,
    reach?: number,
  ) {
    const socket = typeof site === "string" ? rig.sites.get(site)! : site;
    const links = [];
    let length = reach ?? V.length(socket.frame.position);
    for (
      let bone: Bone | null = socket.bone;
      bone;
      bone = rig.parents.get(bone) ?? null
    ) {
      links.push({ length, axes: variables.get(bone) ?? [] });
      length = offsets.get(bone)!;
    }
    links.push({ length, axes: [0, 1, n] });
    return links.reverse();
  }
  function point(time: number, key: IStanceKey): IPoint {
    const { x, y, z } = key.position;
    return { time, values: [...key.x, key.yaw, x, y, z] };
  }
  return function prepare(
    start: IStanceKey, end: IStanceKey, held: readonly IStanceTask[],
    guide?: (
      progress: number,
      tasks: readonly IStanceTask[],
    ) => readonly IStanceTask[],
  ): ((second: number) => ITravelPose) | undefined {
    const duration = end.second - start.second;
    if (!(duration > 0 &&
      duration <= Number.MAX_VALUE) || !held.length)
      return undefined;
    const paths = held.flatMap(({ bearing, shin, relative }) => {
      if (relative) return [chain(bearing.site), chain(relative)];
      const side = bearing.part === "leftFoot"
        ? "Left"
        : bearing.part === "rightFoot"
          ? "Right"
          : undefined;
      return side
        ? [chain(bearing.site), chain("heel" + side), chain("toe" + side)]
        : [chain(bearing.site, shin?.reach)];
    });
    const from = guide && held.length === 1 && hips ? pelvis(start) : undefined;
    const chordVector = from && V.subtract(pelvis(end), from);
    let nodes = [point(0, start), point(1, end)];
    // Solve in progress, not film time. Refinement introduces no extra stops.
    // SciPy e29dcb65 scipy/interpolate/_cubic.py:248-307 and
    // tests/test_polyint.py:549-570 supply the monotone one-sided slopes.
    for (;;) {
      const slopes = nodes[0]!.values.map((_, j) =>
        pchipSlopes(
          nodes.map(({ time, values }) => ({ time, x: values[j]!, z: 0 })),
          "x",
        ),
      );
      const next: IPoint[] = [nodes[0]!];
      function evaluate(i: number, ratio: number, order: 0 | 1): number[] {
        const a = nodes[i]!, b = nodes[i + 1]!;
        const h = b.time - a.time;
        const [, left, to, right] = Interpolation.cubicHermiteBasis(
          ratio,
          order,
        );
        return slopes.map((s, j) => (order ? 0 : a.values[j]!) + to * (b.values[j]! - a.values[j]!) +
          h * (left * s[i]! + right * s[i + 1]!));
      }
      for (let i = 0; i + 1 < nodes.length; ++i) {
        const a = nodes[i]!, b = nodes[i + 1]!;
        const h = b.time - a.time;
        // Differentiate the cubic Bernstein controls (TinySpline bb3b02cd,
        // src/tinyspline.c:2053-2067). Bound derivatives in unit segment time.
        const speed: number[] = [];
        const travel: number[] = [], deviation: number[] = [];
        for (const [j, s] of slopes.entries()) {
          const first = h * s[i]!, last = h * s[i + 1]!;
          const delta = b.values[j]! - a.values[j]!;
          const middle = 3 * delta - first - last;
          // Removing the endpoint chord from Hermite leaves t(1-t)
          // times the linear blend of first-delta and delta-last.
          travel.push(Math.abs(delta));
          deviation.push(
            Math.max(Math.abs(first - delta), Math.abs(last - delta)) / 4,
          );
          speed.push(
            Math.max(Math.abs(first), Math.abs(middle), Math.abs(last)),
          );
        }
        const peak = rest.rate(0.5) / (duration * h);
        if (
          !Number.isFinite(peak) ||
          !Number.isFinite(Math.hypot(...speed) * peak)
        )
          return undefined;
        // For linearly varying angles the second derivative of a
        // rotated unit vector is bounded by the squared sum of angular
        // travels. Its endpoint chord error is at most that bound / 8.
        // The Hermite deviation adds at most one radius per radian.
        // Reserve both endpoint fits for arbitrary pairs of reads.
        const safe = paths.every((links) => {
          let sweep = 0, drift = 0;
          let bendChord = Math.hypot(deviation[n + 1]!, deviation[n + 2]!, deviation[n + 3]!);
          for (const { axes, length } of links) {
            for (const axis of axes) {
              sweep += travel[axis]! * Q.DEG2RAD;
              drift += deviation[axis]! * Q.DEG2RAD;
            }
            bendChord += length * (drift + sweep * sweep / 8);
          }
          return 2 * (Film.FILM_REFINEMENT + bendChord) <= Film.FILM_SLIP &&
            chord(Film.FILM_REFINEMENT_ANGLE) + drift + sweep * sweep / 8 <= chord(Film.FILM_SITE_ATTITUDE);
        });
        if (!safe) {
          const time = a.time + h / 2;
          if (!(a.time < time && time < b.time)) {
            const change = b.values.map((value, j) =>
              Math.abs(value - a.values[j]!),
            );
            const maximum = Math.max(...change);
            const axis = change.indexOf(maximum);
            const bone = model.links.find(
              (l) => l.from <= axis && axis < l.from + l.active.length,
            )?.bone;
            rejected?.(
              `Discontinuous ${bone ?? "root"} at progress ${time} with coordinate change ${maximum}.`,
            );
            return undefined;
          }
          const mid = evaluate(i, 0.5, 0);
          const preferred = mid.slice(0, n);
          const tasks = guide ? guide(time, held) : held;
          const anchor = from && chordVector
            ? V.addScaled(from, chordVector, time)
            : undefined;
          let solved = fit(
            tasks,
            mid[n]!,
            preferred,
            preferred,
            false,
            false,
            anchor,
            false,
            undefined,
            false,
            guide
              ? undefined
              : { x: mid[n + 1]!, y: mid[n + 2]!, z: mid[n + 3]! },
          );
          // A joint near a branch boundary can put the interpolated seed
          // outside the feasible basin. Approach from both fitted endpoints,
          // keeping the original midpoint preference and every contact.
          if (!solved.accepted) for (const endpoint of [a, b]) {
            const seed = preferred.map(
              (value, j) => (endpoint.values[j]! + value) / 2,
            );
            solved = fit(tasks, mid[n]!, seed, preferred, false, false, anchor);
            if (solved.accepted) break;
            solved =
              fit(tasks, mid[n]!, endpoint.values.slice(0, n), preferred, false, false, anchor);
            if (solved.accepted) break;
          }
          if (!solved.accepted) {
            rejected?.(`Residual at ${solved.where} is ${solved.miss} m.`);
            return undefined;
          }
          next.push(
            point(time, {
              x: solved.x,
              yaw: mid[n]!,
              second: time,
              position: solved.root.position,
            }),
          );
        }
        next.push(b);
      }
      if (next.length !== nodes.length) {
        nodes = next;
        continue;
      }
      return function at(second: number): ITravelPose {
        const u = Math.min(1, Math.max(0, (second - start.second) / duration));
        const t = rest.share(u);
        let lo = 0, hi = nodes.length - 1;
        while (hi - lo > 1) {
          const k = Math.floor((lo + hi) / 2);
          if (nodes[k]!.time <= t) lo = k;
          else hi = k;
        }
        const a = nodes[lo]!, b = nodes[hi]!;
        const h = b.time - a.time;
        const ratio = (t - a.time) / h;
        const x = t === a.time
          ? a.values
          : t === b.time
            ? b.values
            : evaluate(lo, ratio, 0);
        const rate = rest.rate(u) / (duration * h);
        const v = evaluate(lo, ratio, 1);
        const turn = yaw(x[n]!);
        const tilt = Q.multiply(turn, pitch(x[0]!));
        const spin: Vector = V.add(
          { x: 0, y: v[n]!, z: 0 },
          V.add(
            Q.rotateVector(turn, { x: v[0]!, y: 0, z: 0 }),
            Q.rotateVector(tilt, { x: 0, y: 0, z: v[1]! }),
          ),
        );
        return {
          root: {
            position: { x: x[n + 1]!, y: x[n + 2]!, z: x[n + 3]! },
            rotation: Q.multiply(entry.rotation, Q.multiply(tilt, roll(x[1]!))),
          },
          velocity: V.scale({ x: v[n + 1]!, y: v[n + 2]!, z: v[n + 3]! }, rate),
          angularVelocity: V.scale(
            Q.rotateVector(entry.rotation, spin),
            rate * Q.DEG2RAD,
          ),
          joints: model.unpack(x),
          limbs: {},
        };
      };
    }
  };
}

const chord = (degrees: number): number => 2 *
  Math.sin(degrees * Q.DEG2RAD / 2);
