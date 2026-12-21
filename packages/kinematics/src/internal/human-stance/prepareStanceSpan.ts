import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryInterpolationOperations as Interpolation,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { AutoMovieHumanoidBone as Bone, IAutoMovieVector3 as Vector } from "@automovie/interface";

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
const chord = (degrees: number): number => 2 * Math.sin(degrees * Q.DEG2RAD / 2);

export function prepareStanceSpan(
  rig: IRig, entry: ITravelPose["root"], model: ReturnType<typeof prepareStanceJoints>,
  fit: ReturnType<typeof prepareStanceFit>, rest: Sampling.IMinimumJerk,
) {
  const n = model.middle.length;
  const hips = rig.skeleton!.bones.find((b) => b.bone === "hips" && !b.parent)?.rest.translation;
  function pelvis(key: IStanceKey): Vector {
    const rotation = Q.multiply(entry.rotation,
      Q.multiply(yaw(key.yaw), Q.multiply(pitch(key.x[0]!), roll(key.x[1]!))));
    return V.add(key.position, Q.rotateVector(rotation, hips!));
  }
  const offsets = new Map(rig.skeleton!.bones.map((b) => [b.bone, V.length(b.rest.translation)]));
  const variables = new Map(model.links.map((link) => [link.bone, link.active.map((_, i) => link.from + i)]));
  function chain(site: string | NonNullable<IStanceTask["relative"]>, reach?: number) {
    const socket = typeof site === "string" ? rig.sites.get(site)! : site;
    const links = [];
    let length = reach ?? V.length(socket.frame.position);
    for (let bone: Bone | null = socket.bone; bone; bone = rig.parents.get(bone) ?? null) {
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
    guide?: (progress: number, tasks: readonly IStanceTask[]) => readonly IStanceTask[],
  ): ((second: number) => ITravelPose) | undefined {
    const duration = end.second - start.second;
    if (!(duration > 0 && duration <= Number.MAX_VALUE) || !held.length) return undefined;
    const paths = held.flatMap(({ bearing, shin, relative }) => {
      if (relative) return [chain(bearing.site), chain(relative)];
      const side = bearing.part === "leftFoot" ? "Left" : bearing.part === "rightFoot" ? "Right" : undefined;
      return side ? [chain(bearing.site), chain("heel" + side), chain("toe" + side)] : [chain(bearing.site, shin?.reach)];
    });
    const from = guide && held.length === 1 && hips ? pelvis(start) : undefined;
    const chordVector = from && V.subtract(pelvis(end), from);
    let nodes = [point(0, start), point(1, end)];
    // Solve in progress, not film time. Refinement introduces no extra stops.
    // SciPy e29dcb65 scipy/interpolate/_cubic.py:248-307 and
    // tests/test_polyint.py:549-570 supply the monotone one-sided slopes.
    for (;;) {
      const slopes = nodes[0]!.values.map((_, j) =>
        pchipSlopes(nodes.map(({ time, values }) => ({ time, x: values[j]!, z: 0 })), "x"));
      const next: IPoint[] = [nodes[0]!];
      function evaluate(i: number, ratio: number, order: 0 | 1): number[] {
        const a = nodes[i]!, b = nodes[i + 1]!;
        const h = b.time - a.time;
        const [, left, to, right] = Interpolation.cubicHermiteBasis(ratio, order);
        return slopes.map((s, j) => (order ? 0 : a.values[j]!) + to * (b.values[j]! - a.values[j]!) +
          h * (left * s[i]! + right * s[i + 1]!));
      }
      for (let i = 0; i + 1 < nodes.length; ++i) {
        const a = nodes[i]!, b = nodes[i + 1]!;
        const h = b.time - a.time;
        // Differentiate the cubic Bernstein controls (TinySpline bb3b02cd,
        // src/tinyspline.c:2053-2067). Bound derivatives in unit segment time.
        const speed: number[] = [], acceleration: number[] = [];
        for (const [j, s] of slopes.entries()) {
          const first = h * s[i]!, last = h * s[i + 1]!;
          const middle = 3 * (b.values[j]! - a.values[j]!) - first - last;
          speed.push(Math.max(Math.abs(first), Math.abs(middle), Math.abs(last)));
          acceleration.push(2 * Math.max(Math.abs(middle - first), Math.abs(last - middle)));
        }
        const peak = rest.rate(0.5) / (duration * h);
        if (!Number.isFinite(peak) || !Number.isFinite(Math.hypot(...speed) * peak)) return undefined;
        // Twice differentiating a chain of unit rotations contributes
        // sum |angle''| + (sum |angle'|)^2 per lever. The chord error of a
        // twice differentiable path is bounded by max |p''| / 8. Reserve
        // both endpoint fit errors for displacement between arbitrary reads.
        const safe = paths.every((links) => {
          let w = 0, alpha = 0, turn = 0;
          let bend = Math.hypot(acceleration[n + 1]!, acceleration[n + 2]!, acceleration[n + 3]!);
          for (const { axes, length } of links) {
            for (const axis of axes) {
              w += speed[axis]! * Q.DEG2RAD;
              alpha += acceleration[axis]! * Q.DEG2RAD;
            }
            turn = w * w + alpha;
            bend += length * turn;
          }
          return 2 * (Film.FILM_REFINEMENT + bend / 8) <= Film.FILM_SLIP &&
            chord(Film.FILM_REFINEMENT_ANGLE) + turn / 8 <= chord(Film.FILM_SITE_ATTITUDE);
        });
        if (!safe) {
          const time = a.time + h / 2;
          if (!(a.time < time && time < b.time)) return undefined;
          const mid = evaluate(i, 0.5, 0);
          const preferred = mid.slice(0, n);
          const tasks = guide ? guide(time, held) : held;
          const anchor = from && chordVector ? V.addScaled(from, chordVector, time) : undefined;
          let solved = fit(tasks, mid[n]!, preferred, preferred, false, false, anchor);
          // A joint near a branch boundary can put the interpolated seed
          // outside the feasible basin. Approach from both fitted endpoints,
          // keeping the original midpoint preference and every contact.
          if (!solved.accepted) for (const endpoint of [a, b]) {
            const seed = preferred.map((value, j) => (endpoint.values[j]! + value) / 2);
            solved = fit(tasks, mid[n]!, seed, preferred, false, false, anchor);
            if (solved.accepted) break;
            solved = fit(tasks, mid[n]!, endpoint.values.slice(0, n), preferred, false, false, anchor);
            if (solved.accepted) break;
          }
          if (!solved.accepted) return undefined;
          next.push(point(time, { x: solved.x, yaw: mid[n]!, second: time, position: solved.root.position }));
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
        const x = t === a.time ? a.values : t === b.time ? b.values : evaluate(lo, ratio, 0);
        const rate = rest.rate(u) / (duration * h);
        const v = evaluate(lo, ratio, 1);
        const turn = yaw(x[n]!);
        const tilt = Q.multiply(turn, pitch(x[0]!));
        const spin: Vector = V.add({ x: 0, y: v[n]!, z: 0 }, V.add(
          Q.rotateVector(turn, { x: v[0]!, y: 0, z: 0 }), Q.rotateVector(tilt, { x: 0, y: 0, z: v[1]! })));
        return {
          root: { position: { x: x[n + 1]!, y: x[n + 2]!, z: x[n + 3]! },
            rotation: Q.multiply(entry.rotation, Q.multiply(tilt, roll(x[1]!))) },
          velocity: V.scale({ x: v[n + 1]!, y: v[n + 2]!, z: v[n + 3]! }, rate),
          angularVelocity: V.scale(Q.rotateVector(entry.rotation, spin), rate * Q.DEG2RAD),
          joints: model.unpack(x), limbs: {},
        };
      };
    }
  };
}
