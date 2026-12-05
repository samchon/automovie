import type { IAutoMovieMotionHumanGrip, IAutoMovieMotionHumanPosture, IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { IContact as IAquaticPropContact } from "./IContact";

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
