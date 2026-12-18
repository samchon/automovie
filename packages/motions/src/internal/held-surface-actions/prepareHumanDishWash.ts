import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanHousehold } from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { DISH_WASH } from "./DISH_WASH";

/**
 * Move the held sponge onto the dish, out, back and clear again.
 *
 * @see https://www.fda.gov/media/164194/download#page=130
 */
export function prepareHumanDishWash(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.IWashDish>,
): ReturnType<typeof DISH_WASH> {
  const { sponge, side, dish, contact, far, clear }: AutoMovieMotionHumanHousehold.IWashDish =
    context.params;
  return DISH_WASH(context, {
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
  });
}
