import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanNeckSurface,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanNeckSurfaceDerive } from "../../../internal/neck/neck-surface/humanNeckSurfaceDerive";

/**
 * A small display copy of the prepared body's actual neck and head exterior.
 *
 * The display band starts at the shoulder envelope's top mean height and uses
 * the public neck-length input as its requested height. This is an explicit
 * display convention, not a recovered menton or clinical neck landmark.
 * Continuous source centre-height selects its intermediate and upper paths; a
 * tilted path is not a horizontal surface cut. The skeleton's radii, joint
 * centres and clinical pose channels remain separate. Two further actual head
 * paths retain the existing one-third/two-thirds display heights toward the
 * source crown pole. No circle or horizontal radial direction replaces their
 * source shape. Both sides are sampled from the prepared full outline without
 * an independent reflection or fit.
 */
export namespace AutoMovieHumanNeckSurface {
  /**
   * Copy four neck paths, two head paths and the prepared source crown.
   *
   * Principal intervals only bracket the continuous centre-height root; their
   * spacing never selects the resulting station. Bisection resolves a bracket
   * to 1e-6 calibration mm in height or station. The neck centre path must
   * cross each neck target once within head/head.lower and each head target
   * once in the head chains, without an interior reversal that hides further
   * crossings inside one principal interval. Endpoint brackets do not prove
   * that premise for arbitrary source curves. Missing or multiple detected
   * crossings are refused rather than clamped or replaced by a skeletal radius.
   * Tangential contacts without a crossing are outside this display
   * convention.
   *
   * The actual lower ring supplies its mean world height. Public neck length
   * defines only the display band's requested height; it neither resizes the
   * source exterior nor identifies a menton. Half and three-quarter heights
   * retain the collar taper and upper tube within this four-layer display LOD.
   * These fractions are display sampling positions, not anatomical landmarks.
   * The head keeps its existing one-third/two-thirds heights between the copied
   * neck top and actual head.upper crown pole; the final height is that pole,
   * not a finite ring. Per-path material phases and projected-polygon zipper
   * coordinates are separate because source chain charts need not coincide.
   *
   * Path lookup scans L principal intervals and performs at most 64
   * evaluations per crossing; only six eight-point rings and their metadata
   * survive. Dense measurement rings are temporary. No parameter, body or cache
   * is retained. A missing or non-positive public length is unsupported here.
   *
   * @param body The same final body used to derive the skeleton.
   * @param scale Calibration millimetres to physical metres, including stature.
   * @param publicTargetCircumferenceMm Public physical mm, separate from source
   *   C.
   * @param publicLengthMm Public physical mm defining the display band height.
   */
  export function derive(
    body: IAutoMovieHumanBodyCalibration,
    scale: number,
    publicTargetCircumferenceMm: number | null,
    publicLengthMm: number | null,
  ): IAutoMovieResult<IAutoMovieHumanNeckSurface.IOutput, IAutoMovieGeometryError, null> {
    return humanNeckSurfaceDerive(
      body,
      scale,
      publicTargetCircumferenceMm,
      publicLengthMm,
    );
  }
}
