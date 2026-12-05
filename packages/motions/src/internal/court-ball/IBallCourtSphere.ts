import type {
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

/** The admitted ball reader and the sphere the launch carries. */
export interface IBallCourtSphere {
  /**
   * The ball's prop reader.
   */
  reader: IAutoMovieMotionHumanPropReader;

  /**
   * Its spherical collider as the launch publishes it.
   */
  sphere: NonNullable<IAutoMovieMotionPropLaunch["sphere"]>;
}
