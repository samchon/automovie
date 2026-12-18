import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IMovementMove } from "./IMovementMove";

/** What one declared travel adds to its entity. */
export interface IMovementTravel {
  /** The film seconds of a clock other than its joints' own. */
  readonly span?: IAutoMovieMotionInterval;

  /** The driven joints. */
  readonly moves?: readonly IMovementMove[];

  /** The cues it publishes. */
  readonly instants?: readonly IAutoMovieMotionEntityPlan.IInstant[];

  /** The cycles it publishes. */
  readonly cycles?: readonly IAutoMovieMotionCycle[];

  /** The root's frame in the course's frame, for a body its own wave turns. */
  readonly lead?: (t: number) => IAutoMovieRigidTransform;

  /**
   * World frames of parts that have no rig, in declared order. They show the
   * movement in place of the root.
   */
  readonly parts?: readonly ((t: number) => IAutoMovieRigidTransform)[];

  /** The authored wind its branches bend in; absent when it reads none. */
  readonly wind?: IAutoMovieWind;
}
