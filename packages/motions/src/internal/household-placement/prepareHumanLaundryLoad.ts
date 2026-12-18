import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanHousehold } from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { LAUNDRY_LOAD } from "./LAUNDRY_LOAD";

/**
 * Rest the bundle's site on the receiving frame, then let go and withdraw.
 *
 * @see https://producthelp.whirlpool.com/Laundry/Washers/Product_Info/Washer_Tips_and_Tricks/Preventing_Damaged_Clothing_in_a_Top_Load_HE_Washer
 */
export function prepareHumanLaundryLoad(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.ILoadLaundry>,
): ReturnType<typeof LAUNDRY_LOAD> {
  const { bundle, side, baseSite, receiving }: AutoMovieMotionHumanHousehold.ILoadLaundry =
    context.params;
  return LAUNDRY_LOAD(context, {
    operands: [
      {
        type: "custodyPlace",
        props: {
          prop: bundle,
          side,
          via: baseSite,
          target: { type: "rest", on: receiving },
          freedom: { type: "fixed" },
          start: "start",
          time: "loaded",
          holdEnd: "released",
          end: "end",
        },
      },
    ],
  });
}
