import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IContact as IAquaticPropContact } from "./IContact";

/** Place a hand on an aquatic prop's handle. */
export interface IGrip {
  wrist(
    handle: IAquaticPropContact["world"],
    slide?: IAutoMovieMotionHumanGrip.ICylinderSlide,
  ): IAutoMovieMotionHumanGrip.ICylinderTarget;

  hold(
    posture: IAutoMovieMotionHumanPosture,
    handle: IAquaticPropContact["world"],
    slide?: IAutoMovieMotionHumanGrip.ICylinderSlide,
  ): IAutoMovieHumanLimbGoal;
}
