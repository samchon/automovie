import type {
  IAutoMovieJointPose,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

/** A body in one shape on the level axis it hangs from, and the free swing it makes there. */
export interface ISwingClock {
  /** The root as the action opens. */
  readonly entry: Frame;
  /** The joints that the body keeps. */
  readonly joints: readonly IAutoMovieJointPose[];
  /** A point of the axis, metres in the world. */
  readonly pivot: Vector;
  /** The axis, a level unit vector. A body that hangs from it goes forward by a positive turn. */
  readonly axis: Vector;
  /** Radians of the mass centre from straight below the axis as the action opens. */
  readonly bearing: number;
  /** Radians per second about the axis as the action opens. */
  readonly rate: number;
  /** The mass centre from the root, in the root's axes. */
  readonly centre: Vector;
  /** Metres of the simple pendulum that swings alike. */
  readonly length: number;
  /** The state in which the weight takes over: at entry, or at the turning point that a draw goes to. */
  readonly free: { readonly angle: number; readonly rate: number };
  /** Whether the body is drawn to its turning point first. */
  readonly drawn: boolean;
  /** Seconds until the free swing returns. */
  readonly seconds: number;
}
