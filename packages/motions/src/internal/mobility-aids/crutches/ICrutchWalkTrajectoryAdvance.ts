import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One crutch advance: when it lifts, when its tip plants, and its two floor
 * frames.
 */
export interface ICrutchWalkTrajectoryAdvance {
  /**
   * Lift begins, action seconds.
   */
  start: number;

  /**
   * The tip plants, action seconds.
   */
  end: number;

  /** Seconds from lift to plant. */
  duration: number;

  /**
   * The floor frames before and after.
   */
  floor: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform];

  /**
   * The position between the floor frames at a blend.
   */
  position: (blend: number) => IAutoMovieVector3;

  /**
   * The rotation between the floor frames at a blend.
   */
  rotation: (blend: number) => IAutoMovieQuaternion;
}
