import { type AutoMovieCoreMotionWing } from "@automovie/core";
import type { IAutoMovieMotionPose } from "@automovie/interface";

export type WingTravels<Link extends string> = (
  state: AutoMovieCoreMotionWing.IState,
) => IAutoMovieMotionPose<Link>["travels"];
