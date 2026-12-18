import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { EVERYDAY_SIT } from "./EVERYDAY_SIT";
import { declareEverydayBalance } from "./declareEverydayBalance";

/** Sit on the declared seat and stay in the posture reached. */
export function everydaySit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): ReturnType<typeof EVERYDAY_SIT> {
  const { balance, ...seating }: IAutoMovieMotionHumanSit.IParams =
    context.params;
  const {
    clock,
    operation,
  }: ReturnType<typeof AutoMovieMotionHumanBase.prepareSeating> =
    AutoMovieMotionHumanBase.prepareSeating(seating);
  return EVERYDAY_SIT(context, {
    timing: clock,
    operands: [operation],
    groups: [
      declareEverydayBalance<"start" | "seatContact">(balance, {
        by: "hips",
        start: "start",
        end: "seatContact",
      }),
    ],
  });
}
