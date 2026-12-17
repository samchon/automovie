import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";

/**
 * One side's fields of a posture.
 */
export interface ISteppingFootSide {
  leg: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbGoal | undefined;
  toes: (
    posture: IAutoMovieMotionHumanPosture,
  ) => readonly [number, number, number] | undefined;
  hip: (
    hips: ReturnType<ReturnType<typeof prepareHipJoints>>,
  ) => IAutoMovieVector3;
  written: (
    posture: IAutoMovieMotionHumanPosture,
    toes: readonly [number, number, number],
    leg: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture;
}
