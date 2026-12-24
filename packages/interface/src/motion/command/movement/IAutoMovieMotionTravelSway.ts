import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieWind } from "../../../physics/IAutoMovieWind";
import type { IAutoMovieMotionBranch } from "./IAutoMovieMotionBranch";

/**
 * Branches bending in the shot's wind.
 *
 * @todo Waits for the engine to drive a joint by a track, a law of time,
 *   another coordinate or its own dynamics. Then that source of a joint
 *   replaces this type.
 */
export interface IAutoMovieMotionTravelSway {
  /** The wind sway. */
  readonly type: "sway";

  /**
   * The branches, each on its own hinge or placed in the world.
   *
   * @minItems 1
   */
  readonly branches: readonly (
    | IAutoMovieMotionTravelSway.IHinge
    | IAutoMovieMotionTravelSway.IPlaced
  )[];

  /** The shot's wind, read at each branch's rest midpoint. */
  readonly wind: IAutoMovieWind;
}

/** Branches of {@link IAutoMovieMotionTravelSway}. */
export namespace IAutoMovieMotionTravelSway {
  /**
   * A branch along +X of the uncoupled hinge it turns on.
   *
   * The hinge stands on the fixed plant or on another branch of the travel: a
   * twig bends on its limb, which carries it. All other joints are fixed.
   */
  export interface IHinge {
    /** The hinge. The branch's base and direction come from its rest. */
    readonly link: string;

    /**
     * The beam. What a limb carries loads it through these values alone: its
     * `leaves` include the area of its twigs and its `density` their mass, since
     * their own beams add nothing to it.
     */
    readonly branch: IAutoMovieMotionBranch;
  }

  /** A branch without a rig. */
  export interface IPlaced {
    /** Its base, world metres. */
    readonly base: IAutoMovieVector3;

    /** Its unit world direction at rest. */
    readonly direction: IAutoMovieVector3;

    /** The beam. */
    readonly branch: IAutoMovieMotionBranch;
  }
}
