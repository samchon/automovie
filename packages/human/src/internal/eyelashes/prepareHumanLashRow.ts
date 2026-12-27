import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import type { IHumanLashAnchor } from "./IHumanLashAnchor";
import type { IHumanLashLaw } from "./IHumanLashLaw";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSurface } from "./IHumanLashSurface";
import { prepareHumanLashAnchor } from "./prepareHumanLashAnchor";
import { prepareHumanLashCrossing } from "./prepareHumanLashCrossing";
import { readHumanLashSeat } from "./readHumanLashSeat";

/**
 * Grow one lid's lashes on the rest skin.
 *
 * The front edge runs one margin ahead of the back one. The
 * follicles stand along it in ranks over the front of the margin, and each
 * shaft leaves straight ahead, curls away from the fissure and fans out toward
 * the canthi. It never comes nearer to the ball than it left it: toward the outer corner the
 * lid looks aside, and a shaft that went straight ahead would lie in its skin.
 * When scaled to physical metres, any shaft that would pierce an overhanging lid
 * fold or margin lip relaxes its emergence pitch and curl smoothly until it clears
 * the local skin while preserving exact segment length and clearance from the ball.
 * A shaft that no pitch clears keeps its own, and the row names it.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): its lashes and its
 *   lid, ported
 *
 * @param surface Rest skin.
 * @param rim Body vertices of the lid's back edge, medial to lateral.
 * @param eye Centre of the eye.
 * @param side The wearer's side.
 * @param row The lid.
 * @param law The lash law.
 * @param seed The person's seed.
 * @param sizing Optional physical sizing: `maxLength` sets the longest lash of this row in
 *   metres and writes the derived `scale`; `scale` applies a previously derived scale.
 * @returns The row, or null for a lid shorter than its lash-free ends.
 */
export function prepareHumanLashRow(
  surface: Pick<IHumanLashSurface, "indices" | "positions" | "ranges">,
  rim: readonly number[],
  eye: AutoMovieVector3Tuple,
  side: "left" | "right",
  row: "upper" | "lower",
  law: IHumanLashLaw,
  seed: number,
  sizing?: { readonly maxLength?: number; scale?: number },
): IHumanLashRow | null {
  const { clamp, cos, hypot, log, pow, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  const { positions }: typeof surface = surface;
  const { ranks, perMm, active, length, diameter, angle, angleSpread, curl }: IHumanLashLaw.IRow = law[row];
  const lateral: number = side === "right" ? 1 : -1;
  const away: number = row === "upper" ? 1 : -1;
  const anchor: ReturnType<typeof prepareHumanLashAnchor> =
    prepareHumanLashAnchor(surface, rim, 2 * law.margin);
  const front: AutoMovieVector3Tuple[] = rim.map((
    vertex: number,
  ): AutoMovieVector3Tuple => {
    const px: number = positions[3 * vertex]!;
    const py: number = positions[3 * vertex + 1]!;
    const pz: number = positions[3 * vertex + 2]!;
    const rx: number = Math.max(0, px - eye[0]);
    const rz: number = pz - eye[2];
    const rLen: number = hypot(rx, rz);
    const ox: number = rLen > 1e-9 ? rx / rLen : 1;
    const oz: number = rLen > 1e-9 ? rz / rLen : 0;
    return anchor([px + law.margin * ox, py, pz + law.margin * oz]).point;
  });
  const arcs: number[] = [0];
  for (let i: number = 1; i < front.length; ++i)
    arcs.push(arcs[i - 1]! + V.distance(front[i]!, front[i - 1]!));
  const span: number = arcs.at(-1)! -
    law.medialExclusion -
    law.lateralExclusion;
  if (span <= 0) return null;
  const count: number = Math.max(1, Math.round(1000 * span * perMm));
  const candidates: number = Math.max(count, Math.round(count / active));

  const random: IHumanHairRandom = createHumanHairRandom(
    SEEDS[side][row] ^ Math.imul(seed, 0x9e3779b9),
  );
  // Box and Muller's transform of two uniform draws.
  function normal(): number {
    return Math.sqrt(-2 * log(1 - random.next())) *
      cos(2 * Math.PI * random.next());
  }
  const grown: Set<number> = new Set(
    Array.from({ length: candidates }, (
      _: unknown,
      i: number,
    ): [number, number] => [random.next(), i])
      .sort(([a]: [number, number], [b]: [number, number]): number => a - b)
      .slice(0, count)
      .map(([, i]: [number, number]): number => i),
  );
  const drafts: IDraftLash[] = [];
  let maxRaw: number = 0;
  let segment: number = 1;
  for (let i: number = 0; i < candidates; ++i) {
    // Every follicle draws, so that a change of their number moves no other lash.
    const s: number = (i + random.next()) / candidates;
    const depth: number = ((i %
      ranks) +
      0.28 +
      0.44 * random.next()) / ranks *
      0.22;
    const long: number = length * (0.5 +
      0.55 * pow(sin(Math.PI * s), 0.65)) *
      clamp(1 + 0.135 * normal(), 0.56, 1.25);
    const fan: number = (s -
      0.43) * 1.42 +
      0.1 * normal() +
      0.105 * sin(51 * s);
    const lean: number = angle + angleSpread * normal();
    const turn: number = Math.max(
      0.05,
      curl * (0.55 + 0.45 * sin(Math.PI * s)) + 0.17 * normal(),
    );
    const thick: number = clamp(
      diameter + 0.000011 * normal(),
      0.000035,
      0.000116,
    );
    if (!grown.has(i)) continue;

    const along: number = law.medialExclusion + span * s;
    while (segment < front.length - 1 && arcs[segment]! < along) ++segment;
    const t: number = (along -
      arcs[segment -
      1]!) /
      (arcs[segment]! -
      arcs[segment -
      1]!);
    const from: AutoMovieVector3Tuple = front[segment - 1]!;
    const to: AutoMovieVector3Tuple = front[segment]!;
    const fx: number = from[0] + t * (to[0] - from[0]);
    const fy: number = from[1] + t * (to[1] - from[1]);
    const fz: number = from[2] + t * (to[2] - from[2]);
    const rx: number = Math.max(0, fx - eye[0]);
    const rz: number = fz - eye[2];
    const rLen: number = hypot(rx, rz);
    const ox: number = rLen > 1e-9 ? rx / rLen : 1;
    const oz: number = rLen > 1e-9 ? rz / rLen : 0;
    const { corners, weights }: IHumanLashAnchor = anchor([
      fx - law.margin * depth * ox,
      fy,
      fz - law.margin * depth * oz,
    ]);
    const seat: AutoMovieVector3Tuple = readHumanLashSeat(positions, {
      corners,
      weights,
    });
    const ray: AutoMovieVector3Tuple = V.sub(seat, eye);
    const out: AutoMovieVector3Tuple = V.scale(
      ray,
      1 / hypot(ray[0], ray[1], ray[2]),
    );
    if (long > maxRaw) maxRaw = long;
    drafts.push({
      corners,
      weights,
      seat,
      out,
      long,
      lean,
      turn,
      fan,
      wiggle: 0.14 * sin(62 * s),
      radius: thick / 2,
    });
  }

  let scale: number = 1;
  let physical: boolean = false;
  if (sizing !== undefined) {
    if (sizing.scale !== undefined) {
      scale = sizing.scale;
      physical = true;
    } else if (sizing.maxLength !== undefined && maxRaw > 0) {
      scale = sizing.maxLength / maxRaw;
      sizing.scale = scale;
      physical = true;
    }
  }

  const crosses = physical
    ? prepareHumanLashCrossing(surface, drafts, maxRaw * scale + 0.004)
    : null;
  const candidate: Float64Array = new Float64Array(3 * (law.segments + 1));
  const roots: IHumanLashRoot[] = [];
  const piercing: number[] = [];
  for (const draft of drafts) {
    const physLen: number = draft.long * scale;
    const path: Float64Array = new Float64Array(3 * (law.segments + 1));
    traceShaft(
      draft.out,
      away,
      lateral,
      law.segments,
      physLen,
      draft.lean,
      draft.turn,
      draft.fan,
      draft.wiggle,
      path,
    );
    if (
      crosses !== null &&
      crosses(draft.seat, path)
    ) {
      let cleared: boolean = false;
      for (let step: number = 1; step <= 24; ++step) {
        const f: number = step / 24;
        const leanTry: number = Math.max(-0.45, draft.lean - 0.75 * f);
        const turnTry: number = Math.max(0.05, draft.turn * (1 - 0.95 * f));
        traceShaft(
          draft.out,
          away,
          lateral,
          law.segments,
          physLen,
          leanTry,
          turnTry,
          draft.fan,
          draft.wiggle,
          candidate,
        );
        if (!crosses(draft.seat, candidate)) {
          path.set(candidate);
          cleared = true;
          break;
        }
      }
      if (!cleared) {
        for (let step: number = 1; step <= 12; ++step) {
          const f: number = step / 12;
          const leanTry: number = draft.lean - 0.75 - 0.55 * f;
          traceShaft(
            draft.out,
            away,
            lateral,
            law.segments,
            physLen,
            leanTry,
            0.05,
            draft.fan,
            draft.wiggle,
            candidate,
          );
          if (!crosses(draft.seat, candidate)) {
            path.set(candidate);
            cleared = true;
            break;
          }
        }
      }
      if (!cleared) piercing.push(roots.length);
    }
    roots.push({
      side,
      row,
      order: roots.length,
      corners: draft.corners,
      weights: draft.weights,
      seat: draft.seat,
      length: physLen,
      path,
      radius: draft.radius,
    });
  }
  return { side, row, eye, span, roots, piercing };
}

interface IDraftLash {
  readonly corners: readonly [number, number, number];
  readonly weights: readonly [number, number, number];
  readonly seat: AutoMovieVector3Tuple;
  readonly out: AutoMovieVector3Tuple;
  readonly long: number;
  readonly lean: number;
  readonly turn: number;
  readonly fan: number;
  readonly wiggle: number;
  readonly radius: number;
}

/** Trace one shaft keeping exact segment length and the clearance cone over the globe. */
function traceShaft(
  out: AutoMovieVector3Tuple,
  away: number,
  lateral: number,
  segments: number,
  length: number,
  lean: number,
  turn: number,
  fan: number,
  wiggle: number,
  path: Float64Array,
): void {
  const { cos, hypot, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
  path[0] = 0;
  path[1] = 0;
  path[2] = 0;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  const segLen: number = length / segments;
  const tangentShare: number = Math.sqrt(Math.max(0, 1 - CLEAR * CLEAR)) *
    segLen;
  for (let k: number = 1; k <= segments; ++k) {
    const u: number = k / segments;
    const a: number = lean + turn * u;
    const aside: number = fan * (0.4 + 1.08 * u) + wiggle * u;
    const step: number = segLen / hypot(1, aside);
    const way: AutoMovieVector3Tuple = [
      step * cos(a),
      step * away * sin(a),
      step * lateral * aside,
    ];
    const outDot: number = V.dot(way, out);
    let [dx, dy, dz]: AutoMovieVector3Tuple = way;
    if (outDot < CLEAR * segLen) {
      // Project onto the clearance cone dot(u, out) = CLEAR while keeping exact segment length.
      const tan: AutoMovieVector3Tuple = V.sub(way, V.scale(out, outDot));
      const tanLen: number = hypot(tan[0], tan[1], tan[2]);
      const projected: AutoMovieVector3Tuple = tanLen > 1e-12
        ? V.add(
            V.scale(out, CLEAR * segLen),
            V.scale(tan, tangentShare / tanLen),
          )
        : V.scale(out, segLen);
      [dx, dy, dz] = projected;
    }
    x += dx;
    y += dy;
    z += dz;
    path[3 * k] = x;
    path[3 * k + 1] = y;
    path[3 * k + 2] = z;
  }
}

/** ESTIMATE: share of its way by which a lash goes out from the ball at least, 38 degrees over the lid. */
const CLEAR: number = 0.62;

/** One stream per row, so that no row moves another. */
const SEEDS: Readonly<Record<"left" | "right", Readonly<Record<"upper" | "lower", number>>>> = {
  left: { upper: 0x6c617368, lower: 0x726f6f74 },
  right: { upper: 0x7068736c, lower: 0x746f6f72 },
};
