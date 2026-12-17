import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanExpressive } from "../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import { EXPRESSIVE_COIN_VANISH_REVEAL } from "./EXPRESSIVE_COIN_VANISH_REVEAL";

/** Keep the coin palmed and open the other hand to show it empty. */
export function expressiveCoinVanishReveal(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.ICoinVanishReveal>,
): ReturnType<typeof EXPRESSIVE_COIN_VANISH_REVEAL> {
  const {
    side,
    coin,
    open,
    opening,
    display,
    recover,
  }: AutoMovieMotionHumanExpressive.ICoinVanishReveal = context.params;
  return EXPRESSIVE_COIN_VANISH_REVEAL(context, {
    timing: {
      phases: [
        { name: "opening", length: opening, fixed: true, event: false },
        { name: "emptyHandShown", length: display, fixed: true },
        { name: "displayEnded", length: recover, fixed: true },
      ],
    },
    operands: [
      {
        type: "custodyCarry",
        props: {
          prop: coin,
          sides: [side === "left" ? "right" : "left"],
          start: "start",
          end: "end",
        },
      },
      {
        type: "handSequence",
        props: {
          side,
          keys: [
            { time: "emptyHandShown", digits: open, stop: true },
            { time: "displayEnded", digits: [], stop: true },
          ],
          back: "end",
        },
      },
    ],
  });
}
