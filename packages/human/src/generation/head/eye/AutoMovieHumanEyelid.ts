import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { HUMAN_EYELID_SAMPLES } from "../../../internal/head/eyelid/HUMAN_EYELID_SAMPLES";
import { humanEyelidColumns } from "../../../internal/head/eyelid/humanEyelidColumns";
import { humanEyelidCreate } from "../../../internal/head/eyelid/humanEyelidCreate";
import { humanEyelidNormalize } from "../../../internal/head/eyelid/humanEyelidNormalize";
import { humanEyelidPrepareSmoothstep } from "../../../internal/head/eyelid/humanEyelidPrepareSmoothstep";
import { humanEyelidRule } from "../../../internal/head/eyelid/humanEyelidRule";
import { humanEyelidSeat } from "../../../internal/head/eyelid/humanEyelidSeat";
import { humanEyelidSurface } from "../../../internal/head/eyelid/humanEyelidSurface";

/**
 * Eyelid margin geometry around one eye opening, from its calibrated
 * contact line and the seated globe.
 *
 * The aperture of an eye is the posterior lid margin: the line where each
 * lid touches the eyeball, meeting the other lid at the two canthi. This
 * module evaluates it at uniform phases and derives, by fixed anatomical
 * rules, everything the skin cut and the eye's appearance build on it:
 *
 * - the globe frame: the biometric globe of {@link AutoMovieHumanEyeGlobe}
 *   seated on the calibrated eye sphere, so the contact line lies on its
 *   anterior surface;
 * - the posterior edge: each margin point moved onto that surface (plus a
 *   hair's clearance) wherever the globe lies behind it, so the lid rests on
 *   the eye without a gap or an overlap; beyond the globe's silhouette, at
 *   the canthi, the calibrated point stays;
 * - the anterior edge (lash line): in front of the posterior edge by the
 *   lid margin's depth, slightly outward, thinning toward the canthi where
 *   the two lids merge;
 * - canthi, lid membership (upper or lower) and the position along each
 *   lid from the medial to the lateral canthus.
 *
 * Frame: calibration millimetres. `forward` is the aperture's line of sight,
 * `up` world up made orthogonal to it, `lateral = forward x up`; for a
 * horizontal `forward` this is the projection of
 * {@link AutoMovieHumanLoftAperture.outline}.
 */
export namespace AutoMovieHumanEyelid {
  /**
   * Lid rule constants in mm.
   *
   * - `band`: width, measured across the margin in projection, of the skin
   *   the lid band replaces outside the contact line. The lofted skin there
   *   reproduces the reference's inward roll into the conjunctival sac only
   *   coarsely, so the band rebuilds the last millimetres of the lid by rule.
   * - `upper`, `lower`: depth of the lid margin along the line of sight, from
   *   the contact line to the anterior edge, for each lid. The margin is
   *   about 2 mm wide (anterior lamella with the lashes to the posterior
   *   edge on the eye, Gray 1918) and inclined to the line of sight; the
   *   reference's anterior lid edge lies 0.6 to 1.1 mm in front of its
   *   contact line.
   * - `offset`: how far the anterior edge lies outward of the posterior edge
   *   in projection.
   * - `taper`: arc length from a canthus over which the margin depth grows
   *   from `merge` of its full value; the lids thin where they meet.
   * - `gap`: clearance of the posterior edge off the globe surface.
   * - `clearance`: least lid thickness over the globe across the band.
   */
  export const rule = humanEyelidRule;

  /** Margin samples per eye. */
  export const SAMPLES = HUMAN_EYELID_SAMPLES;

  /**
   * Evaluate the lid of an eye aperture.
   *
   * @param aperture Eye aperture, its margin the lid contact line
   * @param eye Calibrated eye sphere behind it
   * @returns The lid samples and the seated globe
   */
  export function create(
    aperture: IAutoMovieHumanLoftAperture,
    eye: IAutoMovieHumanEyeSeat,
  ): IAutoMovieHumanEyelid.ILid {
    return humanEyelidCreate(aperture, eye);
  }

  /**
   * Sample the actual canthi and pupil crossings of a generated margin.
   * Read each column's phase. Use create for the fixed uniform grid.
   */
  export function columns(
    aperture: IAutoMovieHumanLoftAperture,
    eye: IAutoMovieHumanEyeSeat,
  ): IAutoMovieHumanEyelid.IColumns {
    return humanEyelidColumns(aperture, eye);
  }

  /**
   * Seated globe frame of an eye: the biometric globe moved along the
   * aperture's line of sight onto the calibrated sphere by
   * {@link AutoMovieHumanEyeGlobe.seat}, as the appearance layer seats the
   * visible eyeball.
   *
   * @param aperture The eye's aperture, for its line of sight
   * @param eye Calibrated eye sphere
   * @returns Globe frame in calibration mm
   */
  export function seat(
    aperture: IAutoMovieHumanLoftAperture,
    eye: IAutoMovieHumanEyeSeat,
  ): IAutoMovieHumanEyelid.IGlobe {
    return humanEyelidSeat(aperture, eye);
  }

  /**
   * Depth of the globe's anterior surface along `forward` at the projection
   * of a point, relative to the globe centre; null beyond its silhouette.
   *
   * @param globe Globe frame
   * @param p Point in mm
   * @returns Depth in mm, or null where the projection misses the globe
   */
  export function surface(
    globe: IAutoMovieHumanEyelid.IGlobe,
    p: Readonly<AutoMovieVector3Tuple>,
  ): number | null {
    return humanEyelidSurface(globe, p);
  }

  /** Vector sum. */
  export function add(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.add(a, b);
  }

  /** Vector difference. */
  export function sub(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.sub(a, b);
  }

  /** Scaled vector. */
  export function scale(
    a: Readonly<AutoMovieVector3Tuple>,
    k: number,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.scale(a, k);
  }

  /** Dot product. */
  export function dot(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): number {
    return AutoMovieGeometrySolidVector.dot(a, b);
  }

  /** Cross product. */
  export function cross(
    a: Readonly<AutoMovieVector3Tuple>,
    b: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return AutoMovieGeometrySolidVector.cross(a, b);
  }

  /** Unit vector; a zero vector stays zero. */
  export function normalize(
    a: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return humanEyelidNormalize(a);
  }

  /** Prepare the Hermite smoothstep between two profile positions. */
  export function prepareSmoothstep(
    a: number,
    b: number,
    smooth: ((ratio: number) => number) | undefined = undefined,
  ): (x: number) => number {
    return humanEyelidPrepareSmoothstep(a, b, smooth);
  }
}
