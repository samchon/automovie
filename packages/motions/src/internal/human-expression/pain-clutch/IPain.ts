import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

/** A self-contact site by hand and the guard around it. */
export interface IPain {
  regions: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidRegion>>;
  angles: IAutoMovieMotionHumanPose.Angles;
}
