import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A performer's displayed state at one second, as pair margins read it. */
export interface IHumanPairState {
  /** The posture, its joints all written. */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The frame of each collider segment the margins read, by its place in the
   * body's segments.
   */
  placed: readonly (IAutoMovieRigidTransform | undefined)[];
}
