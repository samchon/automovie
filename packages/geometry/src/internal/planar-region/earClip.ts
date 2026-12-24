import type { IAutoMovieVector2 } from "@automovie/interface";

import { planarRounding } from "../planar-area/planarRounding";
import { isEar } from "./isEar";

/**
 * Cut ears off one counter-clockwise ring until three corners are left.
 *
 * Each cut retains every remaining boundary vertex, including a straight-edge
 * subdivision. An ear that stands clear of the rounding of its corners comes
 * first. Where none does, the exact sides decide: by them every ring that does
 * not cross itself and encloses an area has an ear.
 *
 * @returns The corners of the triangles, or `null` when the ring crosses itself or encloses
 *   no area.
 */
export function earClip(
  points: readonly IAutoMovieVector2[],
  ring: readonly number[],
): number[] | null {
  const working: number[] = [...ring];
  const triangles: number[] = [];
  const rounding: number = planarRounding(ring.map((corner) => points[corner]!), "x", "y");
  for (let remaining: number = working.length; remaining > 3; --remaining) {
    const size: number = working.length;
    let at: number = working.findIndex(
      (_corner: number, index: number): boolean =>
        isEar(points, working, index, rounding),
    );
    if (at === -1)
      at = working.findIndex((_corner: number, index: number): boolean =>
        isEar(points, working, index),
      );
    if (at === -1) return null;
    triangles.push(
      working[(at + size - 1) % size]!,
      working[at]!,
      working[(at + 1) % size]!,
    );
    working.splice(at, 1);
  }
  triangles.push(working[0]!, working[1]!, working[2]!);
  return triangles;
}
