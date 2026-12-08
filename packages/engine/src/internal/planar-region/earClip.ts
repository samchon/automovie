import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { isEar } from "./isEar";

/**
 * Cut ears off one counter-clockwise ring until three corners are left.
 *
 * Each cut retains every remaining boundary vertex, including a straight-edge
 * subdivision. Input validation does not prove that a floating-point ear search
 * succeeded; a failed search must refuse before an invalid index is emitted.
 */
export function earClip(
  points: readonly IAutoMovieProfilePoint[],
  ring: readonly number[],
): number[] {
  const working: number[] = [...ring];
  const triangles: number[] = [];
  for (let remaining: number = working.length; remaining > 3; --remaining) {
    const size: number = working.length;
    const at: number = working.findIndex(
      (_corner: number, index: number): boolean =>
        isEar(points, working, index),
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
