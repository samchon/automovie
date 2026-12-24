import type { IAutoMovieVector2 } from "@automovie/interface";

import { exactPlanarSide } from "../planar-outline/exactPlanarSide";
import { isEar } from "./isEar";

/**
 * Cut ears off one counter-clockwise ring until three corners are left.
 *
 * Each cut retains every remaining boundary vertex, including a straight-edge
 * subdivision. An ear that stands clear of the rounding of its corners comes
 * first. Where none does, the exact sides decide: by them every ring that does
 * not cross itself and encloses an area has an ear.
 *
 * @throws {Error} When the ring crosses itself or encloses no area.
 */
export function earClip(
  points: readonly IAutoMovieVector2[],
  ring: readonly number[],
): number[] {
  const working: number[] = [...ring];
  const triangles: number[] = [];
  for (let remaining: number = working.length; remaining > 3; --remaining) {
    const size: number = working.length;
    let at: number = working.findIndex(
      (_corner: number, index: number): boolean =>
        isEar(points, working, index),
    );
    if (at === -1)
      at = working.findIndex((_corner: number, index: number): boolean =>
        isEar(points, working, index, exactPlanarSide),
      );
    if (at === -1)
      throw new Error("polygon triangulation could not find a valid ear");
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
