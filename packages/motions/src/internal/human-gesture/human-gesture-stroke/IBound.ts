import type { IAutoMovieMotionHumanGesture } from "@automovie/interface";

import type { IPreparedGesturePlan } from "../IPreparedGesturePlan";

/** A bound stroke returned directly or through its existing posture planner. */
export type IBound = IAutoMovieMotionHumanGesture.IBoundStroke | IPreparedGesturePlan;
