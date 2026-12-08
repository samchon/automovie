import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

/**
 * An admitted seated arm path: whether it hangs and each arm's played trajectory.
 */
export interface IPath {
  hanging: boolean;
  arms: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmTrajectory.Played>
  >;
}
