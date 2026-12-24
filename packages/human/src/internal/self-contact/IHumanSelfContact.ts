import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieHumanSkinInstance } from "@automovie/interface";

import type { IHumanContactInspection } from "./IHumanContactInspection";

/**
 * The self-contact measurement bound to one prepared Human skin: the body
 * skin and its eye and mouth parts as one surface, split into regions.
 *
 * A body vertex belongs to the region of the joint its weight dominates, a
 * roll helper's to the bone it rolls, and an oral lining vertex to `lining`;
 * each part is a region of its piece name.
 */
export interface IHumanSelfContact extends AutoMovieGeometryMeshInspectionOperations.IMeshRegionContact {
  /** The parts after the body skin, in the order their vertices follow it. */
  parts: readonly string[];

  /** The instance's posed body skin and parts as one position array. */
  place(instance: IAutoMovieHumanSkinInstance): Float64Array;

  /** A foreign preparation has no certified triangle correspondence. */
  inspect(
    instance: IAutoMovieHumanSkinInstance,
  ): IHumanContactInspection | { readonly kind: "unknown" };
}
