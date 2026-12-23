import type { AutoMovieClinicalAxis } from "../pose/AutoMovieClinicalAxis";
import type { AutoMovieHumanoidBone } from "./AutoMovieHumanoidBone";

/**
 * A limit that several joints share: the bounds of a weighted sum of joint
 * angles, `min <= sum(weight * angle) <= max`.
 *
 * It only takes away from the joints' own ranges
 * ({@link IAutoMovieJointConstraint}). Joints that each stay in range can
 * together turn farther than the body does. With `by`, the bounds follow a
 * second sum, so one joint's room can depend on where another stands.
 *
 * An angle left at rest (`null`, or a joint the pose does not name) counts with
 * its rest angle. A joint the skeleton lacks counts as zero.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then a term names a coordinate.
 */
export interface IAutoMovieJointSumLimit {
  /**
   * The angles whose sum is bounded.
   *
   * @minItems 1
   */
  of: IAutoMovieJointSumLimit.ITerm[];

  /** The angles whose sum the bounds are read at. Omitted, the sum is zero. */
  by?: IAutoMovieJointSumLimit.ITerm[];

  /**
   * The bounds at rising values of `by`, linear between two entries and held
   * beyond the first and the last. One entry gives fixed bounds.
   *
   * @minItems 1
   */
  bounds: IAutoMovieJointSumLimit.IBound[];
}
export namespace IAutoMovieJointSumLimit {
  /** One joint angle of a sum. */
  export interface ITerm {
    /** The joint. */
    bone: AutoMovieHumanoidBone;

    /** Which of its angles. */
    axis: AutoMovieClinicalAxis;

    /** Its factor in the sum, not zero. */
    weight: number;
  }

  /** The bounds at one value of `by`. */
  export interface IBound {
    /** The sum of `by`, in degrees, above the entry before. */
    at: number;

    /** Least sum of `of`, in degrees. */
    min: number;

    /** Greatest sum of `of`, in degrees, not below `min`. */
    max: number;
  }
}
