import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** A frame in the world with how every unknown moves it. */
export interface IMovedFrame {
  /** Its place and attitude. */
  readonly at: IAutoMovieRigidTransform;

  /**
   * Six rows in world axes, metres and then radians. There is one column for each unknown,
   * and the last one is its velocity per second while no unknown moves.
   */
  readonly columns: Float64Array;

  /** Whether that velocity is known. */
  readonly drifts: boolean;
}
