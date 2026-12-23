import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

import { bothKnees } from "./shapes/bothKnees";

type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/** The back's hold against a wall: both knees and the hips at right angles. */
export const WALL_SEATED: Shape = { pitch: 0, joints: bothKnees(90) };
