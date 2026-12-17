import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanFingerActs } from "../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { REGRASP } from "./REGRASP";

/** Move a held object within or with its hand over the action's length. */
export function fingerActsRegrasp(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IRegrasp>,
): ReturnType<typeof REGRASP> {
  const { prop, side, move }: AutoMovieMotionHumanFingerActs.IRegrasp = context.params;
  return REGRASP(context, {
    operands: [
      {
        type: "custodyRegrip",
        props: { prop, side, move, start: "start", end: "end" },
      },
    ],
  });
}
