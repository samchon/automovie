import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanScheduledInstantReference,
  IAutoMovieMotionMoved,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { MovementResult } from "../movement/MovementResult";

/**
 * What a condition reads of the prepared film. Every reader takes film seconds
 * and refuses on the declared path it is given.
 */
export interface IMotionConditionReads {
  /** Seconds between two readings, such as one film frame; positive. */
  readonly step: number;

  /** The film second of a declared instant. */
  readonly instant: (
    at: number | IAutoMovieMotionHumanScheduledInstantReference,
    path: string,
  ) => MovementResult<number>;

  /** A target's world frame, as the film shows it. */
  readonly frame: (
    target: IAutoMovieMotionFrameTarget,
    path: string,
  ) => MovementResult<(t: number) => IAutoMovieRigidTransform>;

  /** A subject's prepared movement, a person's included. */
  readonly body: (
    subject: string,
    path: string,
  ) => MovementResult<IMotionConditionReads.IBody>;

  /**
   * World points whose hull holds everything the film draws of a subject and
   * of what it carries.
   */
  readonly extent: (
    subject: string,
    path: string,
  ) => MovementResult<(t: number) => readonly IAutoMovieVector3[]>;
}

/** Parts of {@link IMotionConditionReads}. */
export namespace IMotionConditionReads {
  /** What a condition reads of a moving body. */
  export type IBody = Pick<
    IAutoMovieMotionMoved.IBody,
    "end" | "entity" | "pose"
  >;
}
