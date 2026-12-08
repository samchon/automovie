import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPhysicalHullPlane } from "./IPhysicalHullPlane";
import { readSupportingPhysicalHullPlane } from "./readSupportingPhysicalHullPlane";

/**
 * Read the supporting plane of a face's first triple in index order.
 *
 * That is the triple a scan of every triple would meet first on the face;
 * the plane itself when its own triple is that one.
 *
 * @param points The hull's points.
 * @param plane The face's current plane.
 * @param minimumArea The doubled triangle area below which no plane exists.
 * @param tolerance The distance within which a point lies on the plane.
 * @returns The plane of the face's earliest supporting triple.
 */
export function readEarliestPhysicalHullPlane(
  points: readonly IAutoMovieVector3[],
  plane: IPhysicalHullPlane,
  minimumArea: number,
  tolerance: number,
): IPhysicalHullPlane {
  const on: number[] = [];
  plane.member.forEach((included: boolean, index: number): void => {
    if (included) on.push(index);
  });
  for (let a: number = 0; a < on.length; a++)
    for (let b: number = a + 1; b < on.length; b++)
      for (let c: number = b + 1; c < on.length; c++) {
        if (
          on[a] === plane.triple[0] &&
          on[b] === plane.triple[1] &&
          on[c] === plane.triple[2]
        )
          return plane;
        const found: IPhysicalHullPlane | null =
          readSupportingPhysicalHullPlane(
            points,
            on[a]!,
            on[b]!,
            on[c]!,
            minimumArea,
            tolerance,
          );
        if (found !== null) return found;
      }
  return plane;
}
