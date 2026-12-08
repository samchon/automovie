import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import type { SupportHelperRead } from "./SupportHelperRead";

export type SupportPlanTransfer = (
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
  follow: SupportHelperRead | undefined,
) => IAutoMovieMotionHumanActionPlan.Read;
