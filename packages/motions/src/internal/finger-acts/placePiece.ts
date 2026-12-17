import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFingerActs } from "../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import type { PiecePhase } from "./PiecePhase";
import { preparePlacement } from "./preparePlacement";
import { recoveredCuts } from "./recoveredCuts";

/** Place the entered piece and separate the landing and release cues. */
export function placePiece(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.IPiecePlacement>,
  family: "dealCard" | "countMoney",
  landed: "cardLanded" | "pieceLanded",
  released: "cardDealt" | "pieceCounted",
): ReturnType<typeof preparePlacement> {
  const { piece, side, bearing, target, approach, hold, recover }: AutoMovieMotionHumanFingerActs.IPiecePlacement =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<PiecePhase>> =
    AutoMovieMotionHumanPhases.sequenceResult<PiecePhase>(context, {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: landed, length: hold, fixed: true },
        { name: released, length: recover, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<PiecePhase | "start" | "end"> = clock.value;
  const place: IAutoMovieMotionHumanPartCustodyPlace<PiecePhase | "start" | "end"> = {
    type: "custodyPlace",
    get props(): IAutoMovieMotionHumanPartCustodyPlace<PiecePhase | "start" | "end">["props"] {
      return {
        prop: piece,
        side,
        target: { type: "rest", on: target },
        ...(bearing === undefined ? {} : { via: bearing }),
        start: "start",
        time: landed,
        holdEnd: released,
        end: "end",
        recourse: [],
      };
    },
  };
  const prepared: ReturnType<typeof preparePlacement> = preparePlacement(context, {
    clocks: [phases],
    operands: [place],
    family,
    decisive: released,
    // Built after the placement, as a fresh null-prototype table.
    get interrupts(): IAutoMovieMotionHumanPreparedCuts {
      return recoveredCuts(released);
    },
  });
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
