import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  type AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type {
  AutoMovieMotionHumanHousehold,
} from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { HOUSEHOLD_END_CUT } from "./HOUSEHOLD_END_CUT";
import { prepareLaundryDeposit } from "./prepareLaundryDeposit";

/**
 * Stage the laundry bundle's deposit, released grip and withdrawn hand.
 *
 * @see https://producthelp.whirlpool.com/Laundry/Washers/Product_Info/Washer_Tips_and_Tricks/Preventing_Damaged_Clothing_in_a_Top_Load_HE_Washer
 */
export function prepareHumanLaundryLoad(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHousehold.ILoadLaundry>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    bundle, side, baseSite, receiving, approachSeconds, dwellSeconds,
    retractSeconds,
  }: AutoMovieMotionHumanHousehold.ILoadLaundry = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "start" | "approach" | "loaded" | "released" | "end"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "approach", length: approachSeconds, fixed: true, event: false },
        { name: "loaded", length: dwellSeconds, fixed: true },
        { name: "released", length: retractSeconds, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "loaded" | "released" | "end"
  > = timing.value;
  return withContactWarnings(
    prepareLaundryDeposit(context, {
      clocks: [phases],
      operands: [
        {
          type: "custodyPlace",
          get props(): IAutoMovieMotionHumanPartCustodyPlace<
            "start" | "approach" | "loaded" | "released" | "end"
          >["props"] {
            return {
              prop: bundle,
              side,
              via: baseSite,
              target: { type: "rest", on: receiving },
              freedom: { type: "fixed" },
              start: "start",
              time: "loaded",
              holdEnd: "released",
              end: "end",
            };
          },
        } satisfies IAutoMovieMotionHumanPartCustodyPlace<
          "start" | "approach" | "loaded" | "released" | "end"
        >,
      ],
      interrupts: HOUSEHOLD_END_CUT,
    }),
    timing,
  );
}
