import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Injectable anatomical orientation and offset parameters required to construct
 * non-ISB local frames (auricle plane and breast mound root) alongside the
 * ISB/Farkas skeletal segment frames.
 *
 * Mathematical and anatomical basis:
 * - `auriclePlaneNormal`: unit or non-zero outward normal vector (+Z hemisphere
 *   on the stored bilateral side) orthogonalized against the auricle's long
 *   axis via Gram-Schmidt (`Z = perp(n, Y)`).
 * - `breastOriginDepthMm`: positive axial distance along the breast-axis unit
 *   normal from the chest-interior path root to the anterior dome apex frame
 *   origin.
 *
 * Provisional maturity: both parameters are single-specimen priors (`Own` /
 * `ESTIMATE`) until multi-subject auricular protrusion angles and chest-wall
 * breast footprint imaging calibrate them across populations.
 */
export interface IHumanSegmentFrameParams {
  /** Outward-pointing auricular plane normal direction in figure coordinates (non-zero). */
  readonly auriclePlaneNormal: AutoMovieVector3Tuple;
  /**
   * Positive axial distance from breast path root to dome apex origin, mm.
   *
   * @exclusiveMinimum 0
   */
  readonly breastOriginDepthMm: number;
}
