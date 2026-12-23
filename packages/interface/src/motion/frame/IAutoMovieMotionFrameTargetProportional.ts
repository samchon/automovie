import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieBodyMeasure } from "../../skeleton/IAutoMovieBodyMeasure";
import type { IAutoMovieMotionHumanQuantity } from "../human/authoring/IAutoMovieMotionHumanQuantity";
import type { IAutoMovieMotionHumanVariation } from "../human/authoring/IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * A frame beside another target, at distances stated in a performer's own body
 * measures, so that one place fits every body.
 *
 * @example
 *   // One forearm's girth outside the left ear, half a forearm ahead of the jaw.
 *   const place: IAutoMovieMotionFrameTargetProportional = {
 *     type: "proportional",
 *     of: { type: "site", site: "earLeft" },
 *     axes: "heading",
 *     x: { shares: { forearmRadius: 1 } },
 *     z: { from: { type: "site", site: "jawLeft" }, shares: { forearm: 0.5 } },
 *   };
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetProportional {
  /** The variant. */
  type: "proportional";

  /** The target the place is stated from. */
  of: IAutoMovieMotionFrameTarget;

  /**
   * The axes the components are in, which the resulting frame keeps:
   *
   * - `of`: the target's own.
   * - `heading`: level, +Z the way the target faces on the floor, +X to its left
   *   and +Y up.
   * - `stance`: level, +Z from the rear ankle to the lead one as the action is
   *   entered, or the heading when the feet are level.
   * - `world`: the world's.
   *
   * `of` when absent.
   */
  axes?: "of" | "heading" | "stance" | "world";

  /** What the +Z of level axes points at on the floor instead; none when absent. */
  toward?: IAutoMovieMotionFrameTarget;

  /** The component along +X; none when absent. */
  x?: IAutoMovieMotionFrameTargetProportional.IDistance;

  /** The component along +Y; none when absent. */
  y?: IAutoMovieMotionFrameTargetProportional.IDistance;

  /** The component along +Z; none when absent. */
  z?: IAutoMovieMotionFrameTargetProportional.IDistance;

  /**
   * Where the resulting frame's +Z and +Y point, as directions in `axes`, for a
   * thing held in free space at a slant. The frame keeps `axes` when absent.
   */
  facing?: IAutoMovieMotionFrameTargetProportional.IFacing;

  /** The turn of the frame about its +Y; none when absent. */
  yaw?: IAutoMovieMotionFrameTargetProportional.Angle;

  /** The turn of the frame about its +X after the yaw; none when absent. */
  pitch?: IAutoMovieMotionFrameTargetProportional.Angle;
}

/** The distances and turns of a proportional place. */
export namespace IAutoMovieMotionFrameTargetProportional {
  /** A signed distance along one axis. */
  export interface IDistance extends ILength {
    /** The target whose origin the component is measured from; `of` when absent. */
    from?: IAutoMovieMotionFrameTarget;
  }

  /** A length stated in body measures, so that it fits every body. */
  export interface ILength {
    /** Whose body the shares are of; the acting performer when absent. */
    person?: string;

    /** Shares of that person's body measures, added together. */
    shares?: Readonly<Partial<Record<keyof IAutoMovieBodyMeasure, number>>>;

    /**
     * Multiples of round props' radii by subject, added to the shares, such as
     * one radius from a ball's centre to the palm on it. None when absent.
     */
    radii?: Readonly<Record<string, number>>;

    /** Metres added to the shares; none when absent. */
    metres?: number;

    /**
     * A factor on the shares, radii and metres, settled once per key; none when
     * absent.
     */
    factor?: IAutoMovieMotionHumanVariation.IRange | IAutoMovieMotionHumanQuantity;
  }

  /** Two directions that state an attitude; neither needs unit length. */
  export interface IFacing {
    /** Where +Z points. */
    z: IAutoMovieVector3;

    /** Where +Y points. */
    y: IAutoMovieVector3;

    /**
     * The direction kept as stated when the two are not square; the other one
     * comes as near as it allows. `z` when absent.
     */
    exact?: "y" | "z";
  }

  /**
   * Degrees, degrees read at the performer's skill, a quantity in degrees whose
   * repeats share one habit, or a share of a joint's range.
   */
  export type Angle =
    | number
    | IAutoMovieMotionHumanVariation.IRange
    | IAutoMovieMotionHumanQuantity
    | IJointShare;

  /** A turn that fits the performer's own joint. */
  export interface IJointShare {
    /** The variant. */
    type: "jointTwist";

    /** The joint whose outward twist bounds the turn. */
    joint: AutoMovieHumanoidBone;

    /** The share of that twist; a negative share turns inward. */
    share:
      | number
      | IAutoMovieMotionHumanVariation.IRange
      | IAutoMovieMotionHumanQuantity;
  }
}
