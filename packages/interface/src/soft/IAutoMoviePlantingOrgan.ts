import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMesh } from "../model/IAutoMovieMesh";
import type { IAutoMoviePlantingAttachment } from "./IAutoMoviePlantingAttachment";

/**
 * One thing that branches bear at a density, such as a leaf, a blossom, a fruit
 * or a thorn.
 */
export interface IAutoMoviePlantingOrgan {
  /**
   * Name of the organ, unique in the recipe and other than `wood`. The part of
   * the plant's model that draws it has this id.
   */
  id: string;

  /**
   * Organs per metre of a bearing limb, spread evenly from its base to its tip;
   * strictly positive.
   *
   * @exclusiveMinimum 0
   */
  density: number;

  /** Lowest level of a limb that bears it; an integer `>= 0`. */
  minLevel: number;

  /** Size of its mesh in metres on each local axis; each strictly positive. */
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
   * Seeded roll about the bearing branch, in `[0, 1]`. `0` leaves each one
   * in the branch's own frame; `1` allows a complete turn. Rational-circle
   * samples are blended toward identity by normalized quaternion interpolation;
   * the angular distribution is not uniform.
   *
   * @minimum 0
   * @maximum 1
   */
  rollJitter: number;

  /**
   * Where each one stands on the twig's surface. Absent, its middle lies on
   * the twig's centre line and its `+y` along the twig.
   */
  attachment?: IAutoMoviePlantingAttachment;

  /**
   * What is drawn and measured: a mesh of unit size, its middle at the origin and
   * its `+y` from base to tip, so the base's `y` is -0.5. Texture `v` runs from 0
   * at the base to 1 at the tip; without coordinates the texture lies flat on the
   * unit square of `x` and `y`. Without normals those of the faces are taken.
   * Absent, a blade folded along its midrib, its edges raised by one unit of `z`
   * on its upper face.
   */
  mesh?: IAutoMovieMesh;
}
