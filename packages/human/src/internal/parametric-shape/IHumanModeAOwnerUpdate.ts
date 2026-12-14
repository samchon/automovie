import type {
  AutoMovieVector2Tuple,
  IAutoMovieViewAxis,
} from "@automovie/interface";

/**
 * One served owner's wall-scaling parameters at one slider update: the
 * person's family axis and directional tissue scale, both read in the
 * reference's material stations (millimetres).
 *
 * The axis is the placed family path composed with its material length map
 * (`humanMaterialPathCreate`, e.g. `humanF1NativePathTrunk` for the trunk or
 * `humanF1NativePathCreate` for a limb), so reading it at a vertex's fixed
 * material station applies the axial map exactly. The scale is the owner's
 * anchored ratio profile over its caliper sites
 * (`AutoMovieHumanNativeScaleProfile.create`, or the trunk's
 * shoulder-pinned `buildHumanWallScaleProfile`), giving the depth and
 * breadth ratios the native source law applies as `a(s) f_u`, `b(s) f_v`.
 *
 * Passing the spec's own reference axis object with a constant unity scale
 * reproduces the master positions bit-identically for the owner; the
 * evaluator detects exactly that case and copies the master rest positions
 * verbatim.
 */
export interface IHumanModeAOwnerUpdate {
  /** The person's family axis in material stations, mm. */
  axis: IAutoMovieViewAxis.IAxis;

  /**
   * Directional tissue scale `(depthRatio, breadthRatio)` by material
   * station, mm; positive everywhere. A profile built by
   * `AutoMovieHumanNativeScaleProfile.create` carries its constant value,
   * which the unity fast path reads.
   */
  scale: (station: number) => AutoMovieVector2Tuple;
}
