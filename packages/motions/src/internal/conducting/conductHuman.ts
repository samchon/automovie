import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanConduct,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartCustodyCarry,
} from "@automovie/interface";

import { CONDUCT } from "./CONDUCT";
import { HUMAN_CONDUCTING_FIGURES } from "./HUMAN_CONDUCTING_FIGURES";
import { declareHumanBeatFigure } from "./declareHumanBeatFigure";

/** Beat the meter's figure with the baton for this occurrence. */
export function conductHuman(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanConduct.IParams>,
): ReturnType<typeof CONDUCT> {
  const { meter, hand, ...figure }: IAutoMovieMotionHumanConduct.IParams =
    context.params;
  const { clock, operation }: ReturnType<typeof declareHumanBeatFigure> =
    declareHumanBeatFigure({
      ...figure,
      ictuses: HUMAN_CONDUCTING_FIGURES[meter],
    });
  const operations: readonly IAutoMovieMotionHumanOperand[] =
    hand === undefined
      ? [
          {
            type: "sided",
            by: operation.by,
            left: carry("left"),
            right: carry("right"),
          },
          operation,
        ]
      : [carry(hand), operation[hand]];
  return CONDUCT(context, {
    timing: {
      type: "sequence",
      props: {
        ...clock,
        names: {
          "beat.1": "strokeStart",
          [`beat.${(figure.bars ?? 2) * HUMAN_CONDUCTING_FIGURES[meter].length}`]:
            "strokeEnd",
        },
      },
    },
    groups: [operations],
  });

  function carry(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartCustodyCarry {
    return {
      type: "custodyCarry",
      props: { prop: figure.baton, sides: [side], start: "start", end: "end" },
    };
  }
}
