import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";

import { AutoMovieMotionHumanGesture } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { EVERYDAY_GESTURE } from "./EVERYDAY_GESTURE";
import { declareEverydayBalance } from "./declareEverydayBalance";

/** Make one gesture on its own clock over the entered support or a carrier. */
export function everydayGesture(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams>,
): ReturnType<typeof EVERYDAY_GESTURE> {
  const { clock, operations }: IAutoMovieMotionHumanGesture.IStroke =
    AutoMovieMotionHumanGesture.prepareStroke({
      ...context.params,
      hand: AutoMovieMotionHumanDominance.hand(context, context.params.hand),
    });
  return EVERYDAY_GESTURE(context, {
    timing: clock,
    groups: [
      [
        ...operations,
        ...declareEverydayBalance(context.params.balance, {
          by: "hips",
          start: "start",
          end: "end",
        }),
      ],
    ],
  });
}
