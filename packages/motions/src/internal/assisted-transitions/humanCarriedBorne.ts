import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";

import { HUMAN_CARRIED_BORNE } from "./HUMAN_CARRIED_BORNE";
import { declareHumanCarriedClock } from "./declareHumanCarriedClock";
import { declareHumanCarriedWeight } from "./declareHumanCarriedWeight";

/** Be lifted onto a bearer, carried, and set down on the feet or the floor. */
export function humanCarriedBorne(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBorne>,
): ReturnType<typeof HUMAN_CARRIED_BORNE> {
  const { partner, with: second, carry = "piggyback" }:
    IAutoMovieMotionHumanCarried.IBorne = context.params;
  return HUMAN_CARRIED_BORNE(context, {
    timing: declareHumanCarriedClock(context.params),
    groups: [[
      declareHumanCarriedWeight(
        "borne",
        {
          bearer: partner,
          borne: context.subject,
          ...(second === undefined ? {} : { second }),
        },
        carry,
        context.params,
      ),
    ]],
  });
}
