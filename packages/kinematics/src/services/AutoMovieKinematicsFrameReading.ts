import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

import { delayedSecond } from "../internal/frame-reading/delayedSecond";
import { placeFrames } from "../internal/frame-reading/placeFrames";
import type { AutoMovieKinematicsSurfacePreparing } from "./AutoMovieKinematicsSurfacePreparing";
import type { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

/** Place any frame that a staging can name, from the links of its bodies. */
export namespace AutoMovieKinematicsFrameReading {
  /** What is asked, at one moment. */
  export interface IProps {
    /** The bodies, by their numbers. Those of a staging that was read will do. */
    readonly bodies: readonly IBody[];

    /** The relations that hold at this moment, for what a body carries. */
    readonly relations: readonly IRelation[];

    /** Sites on loose parts that the frames read. */
    readonly loose: readonly ILoose[];

    /** The frames. */
    readonly frames: readonly IAutoMovieResolvedFrame[];

    /** The links of every body that the frames read, by the body's number. */
    readonly links: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[];

    /**
     * The same bodies where only their bases place them, for frames that ask for
     * it. `null` when none does.
     */
    readonly bases: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[] | null;

    /** Frames that stay where they were, by the number of their moment, and those that have a track of their own. */
    readonly kept: readonly IKept[];

    /**
     * Greatest error of a length, metres, as the staging of the frames states it. What lies in a
     * surface by no more than this still stands on it, so a line that starts there meets it.
     */
    readonly tolerance: number;
  }

  /** What is read of a body. */
  export interface IBody extends Pick<
    AutoMovieKinematicsSurfacePreparing.ISurfaces,
    "lines"
  > {
    /** Its rig. */
    readonly rig: IAutoMovieResolvedRig;
  }

  /** What is read of a relation. */
  export interface IRelation {
    /** Its first frame. */
    readonly a: IAutoMovieResolvedFrame;

    /** Its second frame. */
    readonly b: IAutoMovieResolvedFrame;

    /** Share of the place of `b` that `a` gives, 0 to 1. */
    readonly lead: number;
  }

  /** A site that moves with the points of a loose part. */
  export interface ILoose {
    /** The frame that reads it. */
    readonly frame: IAutoMovieResolvedFrameLoose;

    /** Where it is in the world. */
    readonly at: IAutoMovieRigidTransform;

    /** Its velocity in world axes, or `null` when the points have none. */
    readonly velocity: Required<IAutoMovieStagingVelocity> | null;
  }

  /** The place that a frame had. */
  export interface IKept {
    /** The frame that stays. */
    readonly frame: IAutoMovieResolvedFrame;

    /** Where it was in the world. */
    readonly at: IAutoMovieRigidTransform;

    /**
     * Its velocity in world axes, for a frame that is read from a movement without some
     * statements. Absent, it stands still.
     */
    readonly velocity?: Required<IAutoMovieStagingVelocity>;
  }

  /**
   * Where a frame is over time that no curve of a body leads: one that belongs to another
   * movement than the one that is asked about, that of the bases, the ways and the additions
   * alone or the one without some statements, and one that follows the points of a loose
   * part. At one second it is an entry of `kept`.
   */
  export interface ITrack {
    /** The frame. It is found again by what it says, since each statement has one of its own. */
    readonly frame: IAutoMovieResolvedFrameDerived | IAutoMovieResolvedFrameLoose;

    /** Seconds in which it is known. */
    readonly interval: IAutoMovieMotionInterval;

    /** Its place in the world, metres. */
    readonly place: IAutoMovieStagedCurve;

    /** Its attitude in the world, a quaternion. */
    readonly attitude: IAutoMovieStagedCurve;
  }

  /** One frame in the world. */
  export interface IPlaced {
    /** Its place and attitude. */
    readonly at: IAutoMovieRigidTransform;

    /**
     * Its velocity in world axes, or `null` when the links have none. It is the
     * one of the frame itself, so a frame that slides over a surface moves
     * against the link that it lies on.
     */
    readonly velocity: Required<IAutoMovieStagingVelocity> | null;
  }

  /** When a frame with a delay is read. */
  export interface IDelayed {
    /** The second. */
    readonly second: number;

    /** The side from which it is read there. */
    readonly side: AutoMovieCompilerSide;

    /** Whether the frame still waits where its bodies began. */
    readonly stands: boolean;
  }

  /**
   * Tell at which second a frame that follows another one later is read, and any other frame at
   * the asked one.
   *
   * Before all bodies that place it have begun, it stands where the last of them began.
   *
   * @param second Second at which the frame is asked.
   * @param begin First second of the movement.
   * @param firstOf Gives the first second of a body.
   */
  export function delay(
    frame: IAutoMovieResolvedFrameDerived,
    second: number,
    side: AutoMovieCompilerSide,
    begin: number,
    firstOf: (body: number) => number,
  ): IDelayed {
    return delayedSecond(frame, second, side, begin, firstOf);
  }

  /**
   * Give the place and the velocity of frames.
   *
   * It needs no staging, so a stored motion is read by it too. It is the only place
   * that says what a frame means: fixed to a link, to a loose
   * part, on a common mass, beside, between or turned toward others, laid onto a
   * surface, kept from another moment, or where a base alone would have it. The
   * solve, the measures, the player and the judge all read it here.
   *
   * Where a rule names no single attitude, one is assumed and a warning tells
   * which: an aim at its own origin keeps the attitude from which it is aimed, one
   * straight backwards turns about the frame's own `+Y`, one along its upright
   * direction takes the least turn, and a mean without a nearest rotation takes that
   * of the greatest weight. A line that meets no surface leaves its frame where it
   * starts, and a frame whose `+Z` stands on the surface is laid by its `+Y`. A frame
   * without a place, such as one on a body that is absent, is told with its reason. The cost is a few steps for each frame, and one
   * search for each frame on a surface.
   */
  export function place(
    props: IProps,
  ): IAutoMovieStagingResult<readonly IPlaced[]> {
    return placeFrames(props);
  }
}
