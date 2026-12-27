import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairStrands } from "./IHumanHairStrands";

/**
 * Read how much of the scalp the lowest stretch of its hair covers.
 *
 * Every hair gives the area of its first centimetre to the skin under it. Short hair
 * is seen through to the skin, and so is a place that long hair leaves, such as
 * the end of a part. Skin there takes the colour of the hair by the share that its
 * own hair hides, for the hair at the root is finer and denser than what is drawn.
 * Hair that lies at random over an area of its own leaves a share of 1 / e bare.
 *
 * A part and a hairline keep their skin, because hair leaves both and gives its area
 * to the skin beside them. Under hair coverage, the scalp is tinted toward the hair
 * colour in proportion to coverage.
 *
 * @param strands Hair of the cut. Short hairs of one row are joined by links
 *   without width.
 * @param centre Middle of the head, figure metres.
 * @returns Share of the skin that is covered at a place, from zero to one.
 */
export function coverHumanScalp(
  strands: Pick<IHumanHairStrands, "count" | "points" | "positions" | "radii">,
  centre: AutoMovieVector3Tuple,
): (place: AutoMovieVector3Tuple) => number {
  const { count, points, positions, radii }: typeof strands = strands;
  /** Place and area of what lies over each cell, four numbers each. */
  const cells: Map<string, number[]> = new Map();
  const place: AutoMovieVector3Tuple = [0, 0, 0];
  for (let hair: number = 0; hair < count; ++hair) {
    let arc: number = 0;
    let far: number = 0;
    for (let k: number = 1; k < points; ++k) {
      const to: number = points * hair + k;
      const from: number = to - 1;
      if (arc === 0) far = away(from);
      if (radii[from] === 0 && radii[to] === 0) {
        arc = 0;
        continue;
      }
      if (arc >= REACH) continue;
      const length: number = AutoMovieGeometryMath.hypot(
        positions[3 * to]! - positions[3 * from]!,
        positions[3 * to + 1]! - positions[3 * from + 1]!,
        positions[3 * to + 2]! - positions[3 * from + 2]!,
      );
      if (length === 0) continue;
      const taken: number = Math.min(length, REACH - arc);
      arc += taken;
      // Pieces shorter than the way over which each is spread, or the hair would begin
      // half a step away from its root and leave a bare strip where it parts.
      const parts: number = Math.ceil(2 * taken / NEAR);
      const end: number = taken === length
        ? radii[to]!
        : radii[from]! + (radii[to]! - radii[from]!) * (taken / length);
      const area: number = taken * (radii[from]! + end) / parts;
      for (let part: number = 0; part < parts; ++part) {
        const share: number = (part + 0.5) / parts * taken / length;
        for (let axis: number = 0; axis < 3; ++axis)
          place[axis] = positions[3 * from + axis]! +
            share * (positions[3 * to +
              axis]! -
              positions[3 * from +
              axis]!) - centre[axis]!;
        // Straight under the hair, as far out as its root.
        const down: number = far / (AutoMovieGeometryMath.hypot(...place) || 1);
        for (let axis: number = 0; axis < 3; ++axis)
          place[axis] = centre[axis]! + down * place[axis]!;
        const key: string = place.map(bin).join();
        const cell: number[] | undefined = cells.get(key);
        if (cell === undefined) cells.set(key, [...place, area]);
        else cell.push(...place, area);
      }
    }
  }

  return ([x, y, z]: AutoMovieVector3Tuple): number => {
    const [i, j, k]: number[] = [bin(x), bin(y), bin(z)];
    let sum: number = 0;
    for (let near: number = 0; near < 27; ++near) {
      const cell: number[] | undefined = cells.get(
        `${i! + near % 3 - 1},${j! + Math.floor(near / 3) % 3 - 1},${k! + Math.floor(near / 9) - 1}`,
      );
      if (cell === undefined) continue;
      for (let at: number = 0; at < cell.length; at += 4) {
        const [dx, dy, dz]: [number, number, number] = [
          cell[at]! - x,
          cell[at + 1]! - y,
          cell[at + 2]! - z,
        ];
        const left: number = 1 - (dx * dx + dy * dy + dz * dz) / (NEAR * NEAR);
        if (left > 0) sum += cell[at + 3]! * left * left;
      }
    }
    // The falling weight holds a third of a flat disc.
    return 1 - AutoMovieGeometryMath.exp(-3 * sum / (Math.PI * NEAR * NEAR));
  };

  function away(point: number): number {
    return AutoMovieGeometryMath.hypot(
      positions[3 * point]! - centre[0],
      positions[3 * point + 1]! - centre[1],
      positions[3 * point + 2]! - centre[2],
    );
  }
}

function bin(value: number): number {
  return Math.floor(value / NEAR);
}

/** ESTIMATE: stretch of a hair that is seen together with its root, metres. */
const REACH: number = 0.01;

/** Distance over which the area of a hair is spread, a cell of the grid that holds its light, metres. */
const NEAR: number = 0.005;
