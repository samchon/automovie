import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Injectable anatomical parameters for the superior auriculocephalic medial
 * tuck relief (`auricle.tilt`), bounding the pinna's superior lateral flare
 * without altering the temporal root port or the concha floor bowl.
 *
 * Scientific and anatomical basis:
 * - `targetVerticalTiltRad` corresponds to the pinna vertical tilt angle `t3`
 *   defined in Fantini et al. (2024), *Proc. 21st Sound and Music Computing
 *   Conference* (`pinna-anthropometry-extraction`, MIT License,
 *   `measure_anthropometry.m:measure_t3`), measured between the tragus and the
 *   superior helix apex in the coronal `(y, z)` plane:
 *   `t3 = atan2(z_top - z_tragus, y_top - y_tragus)`.
 * - Normal human pinnae curve medially toward the temporal bone across the
 *   superior third of the helix (`t3` near `3–8 deg`), whereas an unbent conic
 *   ear frame tilted laterally flares the superior helix away from the skull.
 * - Above the inferior lobule base (`y_base = y_min + 0.15 * (y_max - y_min)`,
 *   `u_y = clamp((y - y_base) / (y_max - y_base), 0, 1)`), a stationary-apex
 *   medial profile `excessTopZ * sin((pi / 2) * u_y)` has zero vertical slope
 *   at the superior apex (`u_y = 1`), preserving the rounded superior helix
 *   dome instead of pinching it into a triangular wedge, while smoothly
 *   limited by the C-inf hyperbolic cap `L * tanh(raw / L)` with
 *   `L = maxProtrusionFraction * max(0, z - z_root(phi))` so the free pinna
 *   remains strictly lateral to the temporal attachment surface and preserves
 *   side-view `(x, y)` contour.
 */
export interface IHumanAuricleSuperiorTiltParams {
  /** Target coronal vertical tilt angle `t3` in radians (`0 <= t3 < pi / 2`). */
  readonly targetVerticalTiltRad: number;
  /** Ear-to-head port rail station along the auricle path, mm (strictly untouched for `s <= rootStationMm`). */
  readonly rootStationMm: number;
  /** Station where the C2 quintic entry from the retroauricular sulcus begins (`> rootStationMm`), mm. */
  readonly entryStartStationMm: number;
  /** Station where the C2 quintic entry reaches full weight (`> entryStartStationMm`), mm. */
  readonly entryEndStationMm: number;
  /** Station where the C2 quintic exit toward the concha wall begins (`> entryEndStationMm`), mm. */
  readonly exitStartStationMm: number;
  /** Station where the C2 quintic exit returns to zero (`> exitStartStationMm` and `<= conchaFloor.blendStartStationMm`), mm. */
  readonly exitEndStationMm: number;
  /**
   * Upper bound on the fraction of local lateral protrusion `z - z_root(phi)` that may be tucked medially.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1
   */
  readonly maxProtrusionFraction: number;
  /** Unit medial displacement axis pointing from the projecting pinna toward the temporal skull (e.g. `[0, 0, -1]` on `+Z` side). */
  readonly medialAxis: AutoMovieVector3Tuple;
  /** Uniform cubic B-spline row count for the synthesized tilt relief (`>= 8`). */
  readonly rows: number;
  /** Uniform cubic B-spline column count for the synthesized tilt relief (`>= 8`). */
  readonly columns: number;
}
