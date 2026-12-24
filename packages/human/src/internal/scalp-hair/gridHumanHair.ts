import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairField } from "./IHumanHairField";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import type { IHumanHairWitness } from "./IHumanHairWitness";
import { meetHumanHairSides } from "./meetHumanHairSides";

/**
 * Index the hairs that cards may cover by cells of four millimetres.
 *
 * A card may only be as wide as hair lies beside it, and it follows the height and
 * takes the shade of that hair. Every cell keeps the mean of its hairs, apart for
 * each side of the parts.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0),
 *   `lateral_witness`: the search for hair beside a card and its limits. It asks the
 *   surface of a scanned mesh, and here the hairs themselves answer.
 *
 * @param strands Hair of the cut.
 * @param hairs Hairs to index.
 * @param sides Side of the parts of every hair of the cut.
 * @param tilts Slope of the density at every point.
 * @param colours Shade of every point, three factors each.
 */
export function gridHumanHair(
  { points, positions }: Pick<IHumanHairStrands, "points" | "positions">,
  hairs: readonly number[],
  sides: ArrayLike<number>,
  tilts: IHumanHairShade["tilts"],
  colours: Float32Array,
): IHumanHairField {
  const cells: Map<number, Float64Array> = new Map();
  const present: Set<number> = new Set();
  for (const hair of hairs) {
    const side: number = sides[hair]!;
    present.add(side);
    for (let k: number = 1; k < points; ++k) {
      const b: number = 3 * (points * hair + k);
      const a: number = b - 3;
      const x: number = positions[b]! - positions[a]!;
      const y: number = positions[b + 1]! - positions[a + 1]!;
      const z: number = positions[b + 2]! - positions[a + 2]!;
      const length: number = Math.hypot(x, y, z);
      if (length === 0) continue;
      const parts: number = Math.ceil(length / CELL);
      for (let part: number = 0; part < parts; ++part) {
        const t: number = (part + 0.5) / parts;
        const px: number = positions[a]! + t * x;
        const py: number = positions[a + 1]! + t * y;
        const pz: number = positions[a + 2]! + t * z;
        const key: number = keyOf(side, bin(px), bin(py), bin(pz));
        let cell: Float64Array | undefined = cells.get(key);
        if (cell === undefined) {
          cell = new Float64Array(13);
          cells.set(key, cell);
        }
        cell[0]! += 1;
        cell[1]! += px;
        cell[2]! += py;
        cell[3]! += pz;
        // A tie turns hair around, so directions are summed to one side.
        const sign: number = (cell[4]! * x + cell[5]! * y + cell[6]! * z < 0 ? -1 : 1) /
          length;
        cell[4]! += sign * x;
        cell[5]! += sign * y;
        cell[6]! += sign * z;
        for (let axis: number = 0; axis < 3; ++axis) {
          cell[7 +
            axis]! +=
            tilts[a +
            axis]! + t * (tilts[b +
            axis]! -
            tilts[a +
            axis]!);
          cell[10 +
            axis]! +=
            colours[a +
            axis]! + t * (colours[b +
            axis]! -
            colours[a +
            axis]!);
        }
      }
    }
  }
  const friends: Map<number, readonly number[]> = new Map([...present].map((
    side: number,
  ): [number, readonly number[]] =>
    [side, [...present].filter((other: number): boolean => meetHumanHairSides(side, other))]));

  return {
    find(
      [x, y, z]: AutoMovieVector3Tuple,
      side: number,
      along: AutoMovieVector3Tuple,
    ): IHumanHairWitness | null {
      let best: Float64Array | null = null;
      let least: number = REACH;
      const [i, j, k]: number[] = [bin(x), bin(y), bin(z)];
      for (const friend of friends.get(side) ?? [])
        for (let near: number = 0; near < 27; ++near) {
          const cell: Float64Array | undefined = cells.get(
            keyOf(friend, i! + near % 3 - 1, j! + Math.floor(near / 3) % 3 - 1, k! + Math.floor(near / 9) - 1),
          );
          if (cell === undefined) continue;
          const n: number = cell[0]!;
          const distance: number = Math.hypot(cell[1]! / n - x, cell[2]! / n - y, cell[3]! / n - z);
          if (distance >= least) continue;
          const lean: number = Math.abs(cell[4]! * along[0] + cell[5]! * along[1] + cell[6]! * along[2]);
          if (lean < ACROSS * Math.hypot(cell[4]!, cell[5]!, cell[6]!))
            continue;
          least = distance;
          best = cell;
        }
      if (best === null) return null;
      const n: number = best[0]!;
      const read = (from: number): AutoMovieVector3Tuple => [best[from]! / n, best[from + 1]! / n, best[from + 2]! / n];
      return { position: read(1), tilt: read(7), colour: read(10) };
    },
  };
}

function bin(value: number): number {
  return Math.floor(value / CELL);
}

/** One number for a cell of a figure within two metres of the origin's cube of four. */
function keyOf(side: number, i: number, j: number, k: number): number {
  return (((side +
    128) * SPAN +
    i +
    SPAN / 2) * SPAN +
    j +
    SPAN / 2) * SPAN +
    k +
    SPAN / 2;
}

/** Cells along each axis of the space, up to four metres to either side. */
const SPAN: number = 2048;

/** Edge of a cell, metres. */
const CELL: number = 0.004;

/** Farthest hair beside a place, the 5 mm of the source over the crown, metres. */
const REACH: number = 0.005;

/** Least cosine between two hairs of one card, the source's. */
const ACROSS: number = 0.36;
