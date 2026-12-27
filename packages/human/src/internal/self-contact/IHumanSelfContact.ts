import type { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieHumanSkinInstance } from "@automovie/interface";

import type { IHumanContactInspection } from "./IHumanContactInspection";
import type { IHumanTissuePlace } from "./IHumanTissuePlace";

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

  /**
   * Find where a pair is pressed deepest and what lies under the skin of each
   * side there; `null` where the pair met nowhere.
   *
   * @param positions The posed positions that the pair was measured on.
   */
  tissue(
    pair: AutoMovieGeometryMeshInspectionOperations.IRegionContactPair,
    positions: ArrayLike<number>,
  ): readonly [IHumanTissuePlace, IHumanTissuePlace] | null;

  /**
   * A foreign preparation has no certified triangle correspondence.
   * @param observe Optional capture observer around readback and measurement.
   *   Excludes the snapshot and construction of the trace.
   */
  inspect(
    instance: IAutoMovieHumanSkinInstance,
    observe?: (phase: "placing" | "placed" | "measuring" | "measured") => void,
  ): IHumanContactInspection | { readonly kind: "unknown" };
}
