import { AutoMovieCoreFilmTolerance } from "@automovie/core";

import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";

/** A carried solid has no skin. Reserve the solver's millimetre slack within the rigid limit. */
export const HUMAN_ARM_HELD_DEPTH: number =
  AutoMovieCoreFilmTolerance.RIGID - HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
