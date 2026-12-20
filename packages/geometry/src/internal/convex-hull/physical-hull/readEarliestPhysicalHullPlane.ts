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
  if (!plane.covering) return plane;
  const on: readonly number[] = plane.indices;
  const t0: number = plane.triple[0];
  const t1: number = plane.triple[1];
  const t2: number = plane.triple[2];
  for (let a: number = 0; a < on.length; a++) {
    const oa: number = on[a]!;
    for (let b: number = a + 1; b < on.length; b++) {
      const ob: number = on[b]!;
      for (let c: number = b + 1; c < on.length; c++) {
        const oc: number = on[c]!;
        if (oa === t0 && ob === t1 && oc === t2) return plane;
        const found: IPhysicalHullPlane | null =
          readSupportingPhysicalHullPlane(
            points,
            oa,
            ob,
            oc,
            minimumArea,
            tolerance,
          );
        if (found !== null) return found;
      }
    }
  }
  return plane;
}
