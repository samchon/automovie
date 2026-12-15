import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";

/**
 * Whether the plane's patch covers a point's horizontal place: each bound
 * closed below and open above.
 */
export function coversQuadrupedFootingPlane(
  plane: Pick<AutoMovieArchetypeQuadrupedFooting.IPlane, "x" | "z">,
  point: Pick<IAutoMovieVector3, "x" | "z">,
): boolean {
  return (
    point.x >= plane.x[0] &&
    point.x < plane.x[1] &&
    point.z >= plane.z[0] &&
    point.z < plane.z[1]
  );
}
