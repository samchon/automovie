import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKneel,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { EVERYDAY_KNEEL } from "./EVERYDAY_KNEEL";
import { declareEverydayBalance } from "./declareEverydayBalance";

/** Lower onto the requested knees, hold, and rise unless told not to. */
export function everydayKneel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>,
): ReturnType<typeof EVERYDAY_KNEEL> {
  const { balance, ...kneeling }: IAutoMovieMotionHumanKneel.IParams =
    context.params;
  const {
    clock,
    operation,
  }: ReturnType<typeof AutoMovieMotionHumanBase.prepareKneelTransition> =
    AutoMovieMotionHumanBase.prepareKneelTransition({
      ...kneeling,
      knee: AutoMovieMotionHumanDominance.foot(context, kneeling.knee),
    });
  return EVERYDAY_KNEEL(context, {
    timing: clock,
    operands: [operation],
    groups: [
      declareEverydayBalance<"start" | "end">(balance, {
        by: "hips",
        start: "start",
        end: "end",
      }),
    ],
  });
}
