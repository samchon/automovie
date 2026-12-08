import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanLegReader } from "../limb-swivel/prepareHumanLegReader";

export interface IFlightTakeoffPushFoot {
  flat: IAutoMovieMotionHumanFoot.IPlacement;
  lift: number;
  read: (posture: IAutoMovieMotionHumanPosture, weight: number) => ReturnType<ReturnType<typeof prepareHumanLegReader>>;
}
