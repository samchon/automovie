import type {
  IAutoMovieGeometryError,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IRegionCorner } from "./IRegionCorner";
import { partPlanarRegion } from "./partPlanarRegion";
import { triangulateAdmittedRegion } from "./triangulateAdmittedRegion";
import { triangulateRegion } from "./triangulateRegion";

/**
 * Cut a region into triangles, and one whose rings cross into those of each part that they bound.
 *
 * A part has corners that no ring states, so the `sourceIndices` of the parts of a faulty region
 * number the corners of the part itself.
 *
 * @param label Name of the region in the finding.
 * @returns One triangulation for a region without a fault. That of each part of a faulty one stands
 *   beside the one finding of `partPlanarRegion`, and there are none where it encloses no area.
 */
export function triangulatePlanarParts(
  outer: readonly IAutoMovieVector2[],
  holes: ReadonlyArray<readonly IAutoMovieVector2[]>,
  label: string,
): IAutoMovieResult<IAutoMovieRegionTriangulation[], IAutoMovieGeometryError> {
  const whole: ReturnType<typeof triangulateRegion> = triangulateRegion(
    outer,
    holes,
    label,
  );
  if (whole.success) return { success: true, value: [whole.value] };
  const admittedParts: IRegionCorner[][][] = [];
  const parted: ReturnType<typeof partPlanarRegion> = partPlanarRegion(
    { outer, holes },
    label,
    whole,
    admittedParts,
  );
  return {
    success: false,
    value: admittedParts.length === parted.value.length
      ? admittedParts.map((rings) => triangulateAdmittedRegion(rings))
      : parted.value.flatMap((part): IAutoMovieRegionTriangulation[] => {
          const cut: ReturnType<typeof triangulateRegion> = triangulateRegion(
            part.outer,
            part.holes ?? [],
            label,
          );
          return cut.success ? [cut.value] : [];
        }),
    errors: parted.success ? whole.errors : parted.errors,
  };
}
