import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";

import { HUMAN_CARRIED_BEARING } from "./HUMAN_CARRIED_BEARING";
import { HUMAN_CARRIED_COUPLING_FIRST } from "./HUMAN_CARRIED_COUPLING_FIRST";
import { declareHumanCarriedClock } from "./declareHumanCarriedClock";
import { declareHumanCarriedWeight } from "./declareHumanCarriedWeight";

/**
 * Take hold of a person, bear them and let them down.
 *
 * Of two helpers, the one whose carry is the other side of the pair is the
 * second.
 */
export function humanCarriedBearing(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBearing>,
): ReturnType<typeof HUMAN_CARRIED_BEARING> {
  const { of: borne, beside, carry = "piggyback" }:
    IAutoMovieMotionHumanCarried.IBearing = context.params;
  const { subject }: typeof context = context;
  const first: IAutoMovieMotionHumanCarried.Carry | undefined =
    beside === undefined ? undefined : HUMAN_CARRIED_COUPLING_FIRST[carry];
  return HUMAN_CARRIED_BEARING(context, {
    timing: declareHumanCarriedClock(context.params),
    groups: [[
      declareHumanCarriedWeight(
        first === undefined ? "bearer" : "second",
        beside === undefined
          ? { bearer: subject, borne }
          : first === undefined
            ? { bearer: subject, borne, second: beside }
            : { bearer: beside, borne, second: subject },
        first ?? carry,
        context.params,
      ),
    ]],
  });
}
