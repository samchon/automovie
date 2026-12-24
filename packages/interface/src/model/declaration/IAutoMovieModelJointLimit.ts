import type { IAutoMovieAngleRange } from "../../skeleton/IAutoMovieAngleRange";

/**
 * A ball joint's flexion as it was measured on bones, which the compiler turns
 * into offsets from the model's own rest.
 *
 * Both forms read the bones square to the joint's `lateral`, which must be level.
 * A bone's direction at rest is the `+Y` of its joint's frame. A rest outside the
 * measured range contradicts it: the joint is then free about this axis, and a
 * finding gives both numbers.
 */
export type IAutoMovieModelJointLimit =
  | IAutoMovieModelJointLimit.IIncluded
  | IAutoMovieModelJointLimit.IRig;
export namespace IAutoMovieModelJointLimit {
  /**
   * The angle between the bone and the one above it, as a goniometer reads it:
   * 180 degrees where the two run straight on.
   *
   * The bone above is the one of the ball joint this one rides.
   */
  export interface IIncluded {
    /** Discriminator. */
    type: "included";

    /**
     * The side the bones close toward: `caudal` by positive flexion, `cranial`
     * by negative flexion.
     */
    side: "caudal" | "cranial";

    /** The least angle, at full flexion, degrees. */
    flexion: number;

    /**
     * The greatest angle, at full extension, degrees, past 180 where the joint
     * overextends. Where no table states the joint's end, state the greatest
     * angle measured in use.
     */
    extension: number;
  }

  /**
   * A range about another rig's own rest, such as a joint's `range` in a MuJoCo
   * file, moved to this model's rest.
   */
  export interface IRig {
    /** Discriminator. */
    type: "rig";

    /** The range about that rest, degrees. */
    range: Readonly<IAutoMovieAngleRange>;

    /** The bone's direction at that rest. */
    bone: IDirection;

    /**
     * The direction of the bone above at that rest, that of the ball joint this
     * one rides. The range then moves with the bend between the two, and without
     * it with the bone's own direction.
     */
    parent?: IDirection;
  }

  /**
   * A direction in the side view: degrees from straight down toward the front,
   * or a bone's end from its top, metres. The front is `lateral` cross up, `+Z`
   * for a `lateral` of `+X`.
   */
  export type IDirection =
    | number
    | {
        /** How far the end lies ahead of the top, metres. */
        ahead: number;

        /** How far the end lies below the top, metres. */
        down: number;
      };
}
