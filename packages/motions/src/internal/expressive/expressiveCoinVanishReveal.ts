import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanExpressive } from "../../expressive/AutoMovieMotionHumanExpressive";
import { recoveryCuts } from "./recoveryCuts";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Open the apparently loaded hand for the reveal of a coin vanish.
 */
export function expressiveCoinVanishReveal(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.ICoinVanishReveal>,
): IAutoMovieMotionHumanPrepared {
  const { side, coin, open, opening, display, recover } = context.params;
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  const holder: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
    prop: coin,
    axis: "coin",
  });
  const phases: IAutoMovieMotionHumanPhases<
    "opening" | "emptyHandShown" | "displayEnded" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "opening",
        length: HumanMotionBound.above(
          "opening",
          opening,
          0,
          "s",
        ),
        fixed: true,
        event: false,
      },
      { name: "emptyHandShown", length: display, fixed: true },
      { name: "displayEnded", length: recover, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: coin,
        sides: [holder],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanHand.sequence(context, {
        phases,
        side,
        keys: [
          { time: "emptyHandShown", digits: open, stop: true },
          { time: "displayEnded", digits: [], stop: true },
        ],
        back: "end",
      }),
    ],
    family: "coinVanishReveal",
    decisive: "emptyHandShown",
    interrupts: recoveryCuts("displayEnded"),
  });
}
