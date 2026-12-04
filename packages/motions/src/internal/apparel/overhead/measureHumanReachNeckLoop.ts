import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPlaceOverHead,
} from "@automovie/interface";

import { humanTimingSeconds } from "../../human-reaction/balance/humanTimingSeconds";
import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";
import type { IHumanNeckLoopCourse as ILoopCourse } from "./IHumanNeckLoopCourse";
import type { IHumanOverHeadMeasure } from "./IHumanOverHeadMeasure";
import { prepareHumanNeckLoopCourse as course } from "../../../authoring/internal/prepareHumanNeckLoopCourse";

/** Measure the prepared passage on the same displayed entry and recipient. */
export function measureHumanReachNeckLoop(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanPlaceOverHead.IMeasure,
): IHumanOverHeadMeasure {
  const { path, lowering }: ILoopCourse = course(context, props);
  const lifted: number = humanTimingTransport(path.lengths[0]!);
  const placed: number = lifted + humanTimingTransport(lowering);
  return { lifted, placed, release: placed + humanTimingSeconds("brief") };
}
