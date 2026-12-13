import type {
  IAutoMovieMotionHumanContactWindowGround,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanLegReader } from "../limb-swivel/prepareHumanLegReader";

export interface IFlightTakeoffPushFoot {
  /** The level surface the foot stands on and pushes off. */
  support: IAutoMovieMotionHumanContactWindowGround | IAutoMovieMotionHumanContactWindowPropSupport;
  flat: IAutoMovieMotionHumanFoot.IPlacement;
  lift: number;
  read: (
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
  ) => {
    goal: ReturnType<ReturnType<typeof prepareHumanLegReader>>;
    toes: readonly [number, number, number];
  };
}
