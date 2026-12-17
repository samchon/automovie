import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanFingerActs } from "../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { PIECE_PLACEMENT } from "./PIECE_PLACEMENT";
import { recoveredCuts } from "./recoveredCuts";

/** Place the entered piece, with its own names for the landing and the release. */
export function placePiece(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IPiecePlacement>,
  family: "dealCard" | "countMoney",
  landed: "cardLanded" | "pieceLanded",
  released: "cardDealt" | "pieceCounted",
): ReturnType<typeof PIECE_PLACEMENT> {
  const { piece, side, bearing, target, approach, hold, recover }: AutoMovieMotionHumanFingerActs.IPiecePlacement =
    context.params;
  return PIECE_PLACEMENT(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: landed, length: hold, fixed: true },
        { name: released, length: recover, fixed: true },
      ],
    },
    operands: [
      {
        type: "custodyPlace",
        props: {
          prop: piece,
          side,
          target: { type: "rest", on: target },
          ...(bearing === undefined ? {} : { via: bearing }),
          start: "start",
          time: landed,
          holdEnd: released,
          end: "end",
          recourse: [],
        },
      },
    ],
    family,
    decisive: released,
    interrupts: recoveredCuts(released),
  });
}
