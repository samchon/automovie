import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import type { IHumanLashAnchor } from "./IHumanLashAnchor";
import type { IHumanLashLaw } from "./IHumanLashLaw";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSurface } from "./IHumanLashSurface";
import { prepareHumanLashAnchor } from "./prepareHumanLashAnchor";
import { readHumanLashSeat } from "./readHumanLashSeat";

/**
 * Grow one lid's lashes on the rest skin.
 *
 * The front edge runs one margin ahead of the back one. The
 * follicles stand along it in ranks over the front of the margin, and each
 * shaft leaves straight ahead, curls away from the fissure and fans out toward
 * the canthi. It never comes nearer to the ball than it left it: toward the outer corner the
 * lid looks aside, and a shaft that went straight ahead would lie in its skin.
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
 * @returns The row, whose lengths and paths count the upper lid's length scale
 *   as one metre, or null for a lid shorter than its lash-free ends.
 */
export function prepareHumanLashRow(
  surface: Pick<IHumanLashSurface, "indices" | "positions">,
  rim: readonly number[],
  eye: AutoMovieVector3Tuple,
  side: "left" | "right",
  row: "upper" | "lower",
  law: IHumanLashLaw,
  seed: number,
): IHumanLashRow | null {
  const { clamp, pow, sin }: typeof AutoMovieGeometryMath = AutoMovieGeometryMath;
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
    const rLen: number = Math.hypot(rx, rz);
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

  const random: IHumanHairRandom = createHumanHairRandom(SEEDS[side][row] ^ Math.imul(seed, 0x9e3779b9));
  // Box and Muller's transform of two uniform draws.
  function normal(): number {
    return Math.sqrt(-2 * Math.log(1 - random.next())) *
      Math.cos(2 * Math.PI * random.next());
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
  const roots: IHumanLashRoot[] = [];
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
      0.55 * pow(Math.sin(Math.PI * s), 0.65)) *
      clamp(1 + 0.135 * normal(), 0.56, 1.25);
    const fan: number = (s -
      0.43) * 1.42 +
      0.1 * normal() +
      0.105 * Math.sin(51 * s);
    const lean: number = angle + angleSpread * normal();
    const turn: number = Math.max(0.05, curl * (0.55 + 0.45 * sin(Math.PI * s)) + 0.17 * normal());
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
    const rLen: number = Math.hypot(rx, rz);
    const ox: number = rLen > 1e-9 ? rx / rLen : 1;
    const oz: number = rLen > 1e-9 ? rz / rLen : 0;
    const { corners, weights }: IHumanLashAnchor = anchor([
      fx - law.margin * depth * ox,
      fy,
      fz - law.margin * depth * oz,
    ]);
    const seat: AutoMovieVector3Tuple = readHumanLashSeat(positions, { corners, weights });
    const ray: AutoMovieVector3Tuple = V.sub(seat, eye);
    const out: AutoMovieVector3Tuple = V.scale(ray, 1 / Math.hypot(...ray));
    const path: Float64Array = new Float64Array(3 * (law.segments + 1));
    let [x, y, z]: AutoMovieVector3Tuple = [0, 0, 0];
    for (let k: number = 1; k <= law.segments; ++k) {
      const u: number = k / law.segments;
      const a: number = lean + turn * u;
      const aside: number = fan * (0.4 +
        1.08 * u) +
        0.14 * Math.sin(62 * s) * u;
      const segLen: number = long / law.segments;
      const step: number = segLen / Math.hypot(1, aside);
      const way: AutoMovieVector3Tuple = [step * Math.cos(a), step * away * Math.sin(a), step * lateral * aside];
      const outDot: number = V.dot(way, out);
      let [dx, dy, dz]: AutoMovieVector3Tuple = way;
      if (outDot < CLEAR * segLen) {
        // Project onto the clearance cone dot(u, out) = CLEAR while keeping exact segment length.
        const tan: AutoMovieVector3Tuple = V.sub(way, V.scale(out, outDot));
        const tanLen: number = Math.hypot(...tan);
        const tangentShare: number = Math.sqrt(Math.max(0, 1 - CLEAR * CLEAR)) * segLen;
        const projected: AutoMovieVector3Tuple = tanLen > 1e-12
          ? V.add(V.scale(out, CLEAR * segLen), V.scale(tan, tangentShare / tanLen))
          : V.scale(out, segLen);
        [dx, dy, dz] = projected;
      }
      x += dx;
      y += dy;
      z += dz;
      path.set([x, y, z], 3 * k);
    }
    roots.push({
      side,
      row,
      order: roots.length,
      corners,
      weights,
      seat,
      length: long,
      path,
      radius: thick / 2,
    });
  }
  return { side, row, eye, span, roots };
}

/** ESTIMATE: share of its way by which a lash goes out from the ball at least, 38 degrees over the lid. */
const CLEAR: number = 0.62;

/** One stream per row, so that no row moves another. */
const SEEDS: Readonly<Record<"left" | "right", Readonly<Record<"upper" | "lower", number>>>> = {
  left: { upper: 0x6c617368, lower: 0x726f6f74 },
  right: { upper: 0x7068736c, lower: 0x746f6f72 },
};
