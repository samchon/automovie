import type { AutoMovieHumanSide, IAutoMovieMotionHumanArmTrajectory } from "@automovie/interface";

export interface IPath {
  hanging: boolean;
  arms: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmTrajectory.Played>
  >;
}
