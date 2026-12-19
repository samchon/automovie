import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";

import { AutoMovieMotionHumanGesture } from "../../primitives/human/authoring/gesture/AutoMovieMotionHumanGesture";
import { bindBySide } from "../layered-action/bindBySide";
import { EVERYDAY_GESTURE } from "./EVERYDAY_GESTURE";
import { declareEverydayBalance } from "./declareEverydayBalance";

/** Make one gesture on its own clock over the entered support or a carrier. */
export function everydayGesture(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams>,
): ReturnType<typeof EVERYDAY_GESTURE> {
  return EVERYDAY_GESTURE(
    context,
    bindBySide<IAutoMovieMotionHumanGesture.Phase>(
      context.params.hand ?? { type: "dominant", limb: "hand" },
      (hand: AutoMovieHumanSide) => {
        const { clock, operations }: IAutoMovieMotionHumanGesture.IStroke =
          AutoMovieMotionHumanGesture.prepareStroke({ ...context.params, hand });
        return {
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
        };
      },
    ),
  );
}
