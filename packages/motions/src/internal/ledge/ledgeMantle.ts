import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanLedge } from "../../climbing/AutoMovieMotionHumanLedge";
import { ascend } from "./ascend";

/**
 * Press over a grippable ledge and finish crouched on top.
 */
export function ledgeMantle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IAscent>,
): IAutoMovieMotionHumanPrepared {
  return ascend(context, "mantle", "crouched");
}
