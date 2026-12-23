import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

/** Place any frame that a staging can name, from the links of its bodies. */
export namespace AutoMovieKinematicsFrameReading {
  /** What is asked, at one moment. */
  export interface IProps {
    /** The staging that was read, for its bodies, relations and surfaces. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The frames. */
    readonly frames: readonly IAutoMovieResolvedFrame[];

    /** The links of every body that the frames read, by the body's number. */
    readonly links: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[];

    /**
     * The same bodies where only their bases place them, for frames that ask for
     * it. \`null\` when none does.
     */
    readonly bases: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[] | null;

    /** Frames that stay where they were, by the number of their moment. */
    readonly kept: readonly IKept[];
  }

  /** The place that a frame had. */
  export interface IKept {
    /** The frame that stays. */
    readonly frame: IAutoMovieResolvedFrame;

    /** Where it was in the world. */
    readonly at: IAutoMovieRigidTransform;
  }

  /** One frame in the world. */
  export interface IPlaced {
    /** Its place and attitude. */
    readonly at: IAutoMovieRigidTransform;

    /**
     * Its velocity in world axes, or \`null\` when the links have none. It is the
     * one of the frame itself, so a frame that slides over a surface moves
     * against the link that it lies on.
     */
    readonly velocity: Required<IAutoMovieStagingVelocity> | null;
  }

  /**
   * Give the place and the velocity of frames.
   *
   * It is the only place that says what a frame means: fixed to a link, to a loose
   * part, on a common mass, beside, between or turned toward others, laid onto a
   * surface, kept from another moment, or where a base alone would have it. The
   * solve, the measures, the player and the judge all read it here.
   *
   * A frame without a place is refused with its reason: a line that meets no
   * surface, or an aim at its own origin. It changes nothing. The cost is a few
   * steps for each frame, and one search for each frame on a surface.
   */
  export function place(props: IProps): IAutoMovieStagingResult<readonly IPlaced[]> {
    // @todo Compute each kind of frame with its velocity from the links that it
    // names. One definition keeps the solve and the judge from reading different
    // places.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsFrameReading.place", props);
  }
}
