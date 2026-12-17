import type {
  IAutoMovieMotionHumanCarriedLift,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesSplit,
} from "@automovie/interface";

import type { CarriedPhase } from "./CarriedPhase";

/**
 * Declare a carry's lift, hold and set-down inside its seconds.
 *
 * The lift takes 0.4 seconds when the author states none (provisional, as no
 * measured length of a pick-up into these carries was found).
 */
export function declareHumanCarriedClock({
  hold = 2,
  lift = 0.4,
  setDown = 0,
}: IAutoMovieMotionHumanCarriedLift.IParams & {
  hold?: number;
}): IAutoMovieMotionHumanPhases.ISequence<CarriedPhase> {
  const carried: IAutoMovieMotionHumanPhasesSplit = {
    type: "split",
    of: hold,
    lead: lift,
    take: "rest",
  };
  return {
    phases: [
      { name: "lift", length: lift, fixed: true },
      {
        name: "held",
        length: { type: "split", of: carried, lead: setDown, take: "rest" },
        fixed: true,
      },
      { name: "setDown", length: setDown, fixed: true },
    ],
  };
}
