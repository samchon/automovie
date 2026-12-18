import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanShiftStandingWeight,
} from "@automovie/interface";

import { AutoMovieMotionHumanBalance } from "../../primitives/human/authoring/balance/AutoMovieMotionHumanBalance";
import { EVERYDAY_SHIFT_STANDING_WEIGHT } from "./EVERYDAY_SHIFT_STANDING_WEIGHT";
import { SHIFT_TRANSFER } from "./SHIFT_TRANSFER";

/** Shift the weight sideways over both feet, hold, and return when asked. */
export function everydayShiftStandingWeight(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanShiftStandingWeight>,
): ReturnType<typeof EVERYDAY_SHIFT_STANDING_WEIGHT> {
  const {
    by,
    duration,
    hold,
    returnDuration,
  }: IAutoMovieMotionHumanShiftStandingWeight = context.params;
  return EVERYDAY_SHIFT_STANDING_WEIGHT(context, {
    timing: {
      phases: [
        {
          name: "transfer",
          length: duration ?? { type: "range", range: SHIFT_TRANSFER },
          fixed: true,
          event: false,
        },
        { name: "shifted", length: hold ?? 0, still: true },
        ...(returnDuration === undefined
          ? []
          : [
              {
                name: "release" as const,
                length: returnDuration,
                fixed: true,
              },
            ]),
      ],
      ...(returnDuration === undefined ? {} : { names: { end: "returned" } }),
    },
    operands: [
      AutoMovieMotionHumanBalance.lateralShift<"start" | "shifted" | "release" | "end">({
        by,
        start: "start",
        end: "end",
        rise: { start: "start", end: "shifted" },
        fall:
          returnDuration === undefined ? 0 : { start: "release", end: "end" },
      }),
    ],
  });
}
