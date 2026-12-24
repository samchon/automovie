import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMoviePlantingLeafAttachment } from "./IAutoMoviePlantingLeafAttachment";

/**
 * The leaf rule.
 *
 * Leaves retain translation, quaternion rotation and independent axis scale as
 * full TRS occurrences. The recipe does not replace that representation with
 * yaw-only or uniform scale; downstream Float32 and GPU conversion still has
 * its own precision limits.
 */
export interface IAutoMoviePlantingFoliage {
  /**
   * Leaves per metre of bearing branch; strictly positive.
   *
   * @exclusiveMinimum 0
   */
  density: number;

  /** Lowest branch level that bears leaves; an integer `>= 0`. */
  minLevel: number;

  /** Prototype leaf size in metres on each local axis; each strictly positive. */
  size: IAutoMovieVector3;

  /**
   * Seeded relative size perturbation in `[0, 1)`; one factor multiplies all
   * three prototype axes, preserving their proportions in representable
   * arithmetic.
   *
   * @minimum 0
   * @exclusiveMaximum 1
   */
  scaleJitter: number;

  /**
   * Seeded roll about the bearing branch, in `[0, 1]`. `0` leaves every blade
   * in the branch's own frame; `1` allows a complete turn. Rational-circle
   * samples are blended toward identity by normalized quaternion interpolation;
   * the angular distribution is not uniform.
   *
   * @minimum 0
   * @maximum 1
   */
  rollJitter: number;

  /**
   * Where each blade stands on the twig's surface. Absent, its middle lies on
   * the twig's centre line and its `+y` along the twig.
   */
  attachment?: IAutoMoviePlantingLeafAttachment;

  /**
   * The leaf that is drawn and measured: an indexed mesh with normals and
   * texture coordinates, of unit size, its middle at the origin and its `+y`
   * from base to tip, so the base's `y` is -0.5. Texture `v` runs from 0 at the
   * base to 1 at the tip. Absent, a blade folded along its midrib, its edges
   * raised by one unit of `z` on its upper face.
   */
  leaf?: IAutoMovieMesh;
}
