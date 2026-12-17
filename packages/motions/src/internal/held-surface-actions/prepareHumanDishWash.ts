import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanHousehold,
} from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { HOUSEHOLD_END_CUT } from "../household-placement/HOUSEHOLD_END_CUT";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { DISH_WASH } from "./DISH_WASH";
import type { DishWashPhase } from "./DishWashPhase";

/**
 * Stage the scrub course and preserve the dish-washing grip.
 *
 * @see https://www.fda.gov/media/164194/download#page=130
 */
export function prepareHumanDishWash(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IWashDish>,
): ReturnType<typeof DISH_WASH> {
  const {
    sponge, side, dish, contact, far, clear, approachSeconds, outSeconds,
    backSeconds, liftSeconds,
  }: AutoMovieMotionHumanHousehold.IWashDish = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    DishWashPhase | "start" | "end"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "scrubStart", length: outSeconds, fixed: true },
        { name: "scrubTurn", length: backSeconds, fixed: true },
        { name: "scrubEnd", length: liftSeconds, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  return withContactWarnings(
    DISH_WASH(context, {
      clocks: [timing.value],
      operands: [
        {
          type: "custodyMove",
          props: {
            prop: sponge,
            lead: side,
            frame: dish,
            path: [
              { time: "scrubStart", pose: contact },
              { time: "scrubTurn", pose: far },
              { time: "scrubEnd", pose: contact },
              { time: "end", pose: clear },
            ],
          },
        },
      ],
      interrupts: HOUSEHOLD_END_CUT,
    }),
    timing,
  );
}
