import type {
  AutoMovieCoreMotionPath,
} from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A root's prepared motion and what its course offers the joints. */
export interface IMovementRoot {
  /** The course's film seconds. Null for a course without a clock of its own. */
  readonly span: IAutoMovieMotionInterval | null;

  /** The course's cues in time order. */
  readonly instants: readonly IAutoMovieMotionEntityPlan.IInstant[];

  /** The root at a film second, world metres. */
  readonly at: (t: number) => IAutoMovieRigidTransform;

  /** The root with its rates, or null where the course has no closed form. */
  readonly rate: (t: number) => IAutoMovieMotionFrameSample | null;

  /** Each flight leg's film seconds, in the legs' order. */
  readonly legs?: readonly IAutoMovieMotionInterval[];

  /** Each rotor's blade angle about body +Y, degrees, in the rotors' order. */
  readonly blades?: (t: number) => readonly number[];

  /** How far the body's spring leg is shortened, metres. */
  readonly compression?: {
    /** The most it is shortened by. */
    readonly greatest: number;

    /** Its shortening at a film second. */
    readonly at: (t: number) => number;
  };

  /** The path the root's leading point runs on and its distance along it. */
  readonly track?: {
    /** The prepared path. */
    readonly path: AutoMovieCoreMotionPath.IPrepared;

    /** The leading point's arc distance at a film second, metres. */
    readonly head: (t: number) => number;
  };

  /** The boom's angle from the centreline, degrees, positive to the left. */
  readonly boom?: (t: number) => number;
}
