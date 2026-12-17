import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import type { IHumanStandSettle } from "../foot-support/IHumanStandSettle";

export interface IPrepareStandReading {
  stand: IHumanStandSettle;
  settle: number;
  posture: IAutoMovieMotionHumanActionPlan.Read;
  preparePosture(
    channels: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read;
}
