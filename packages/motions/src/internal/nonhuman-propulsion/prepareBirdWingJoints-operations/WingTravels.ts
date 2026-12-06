import { type AutoMovieEngineMotionWing } from "@automovie/engine";
import type { IAutoMovieMotionPose } from "@automovie/interface";

export type WingTravels<Link extends string> = (
  state: AutoMovieEngineMotionWing.IState,
) => IAutoMovieMotionPose<Link>["travels"];
