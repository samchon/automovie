import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTrunkLean,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanShiftStandingWeight,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../primitives/human/authoring/balance/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { SHIFT_TRANSFER } from "./SHIFT_TRANSFER";
import { prepareStandingShift } from "./prepareStandingShift";

/**
 * Shift the weight sideways with both feet planted: the hips travel `by`
 * metres toward the performer's left (negative, the right) with the trunk
 * upright, hold, and return when a return time is given, preserving the
 * entered standing posture under the lateral shift.
 */
export function everydayShiftStandingWeight(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanShiftStandingWeight>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { by, duration, hold = 0, returnDuration: returnSeconds } = context.params;
  for (const [axis, value, unit] of [
    ["by", Math.abs(by), "m"],
    ["duration", duration, "s"],
    ["hold", hold, "s"],
    ["returnSeconds", returnSeconds, "s"],
  ] as const) {
    if (value === undefined) continue;
    const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit,
        ...(axis === "hold" ? {} : { open: "minimum" as const }),
      },
    );
    if (!admitted.success) return humanValidationFailure(context, admitted.errors);
  }
  const shift: ReturnType<typeof AutoMovieMotionHumanBalance.lateralShift> =
    AutoMovieMotionHumanBalance.lateralShift(context, by);
  if (!shift.success) return shift;
  const transfer: IAutoMovieMotionHumanPhases.Length = duration ?? {
    type: "range",
    range: SHIFT_TRANSFER,
  };
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"transfer" | "shifted" | "release", "returned">> =
    AutoMovieMotionHumanPhases.sequenceResult<"transfer" | "shifted" | "release", "returned">(context, {
    ...(returnSeconds === undefined ? {} : { names: { end: "returned" } }),
    phases: [
      { name: "transfer", length: transfer, fixed: true, event: false },
      { name: "shifted", length: hold, still: true },
      ...(returnSeconds === undefined
        ? []
        : [{ name: "release" as const, length: returnSeconds, fixed: true }]),
    ],
  });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  return prepareStandingShift(context, {
    clocks: [phases],
    parts: [
      withContactWarnings(AutoMovieMotionHumanBase.enteredStanding(context, { phases }), clock),
    ],
    operands: [
      {
        type: "trunkLean",
        // The lean reads its spans only once the entered stance binds.
        get props(): IAutoMovieMotionHumanPartTrunkLean<"start" | "transfer" | "shifted" | "release" | "returned" | "end">["props"] {
          return {
            start: "start",
            end: "end",
            rise: AutoMovieMotionHumanPhases.span(phases, "start", "shifted"),
            fall:
              returnSeconds === undefined
                ? 0
                : AutoMovieMotionHumanPhases.span(phases, "release", "end"),
            ...shift.value,
          };
        },
      },
    ],
    get interrupts(): IAutoMovieMotionHumanPreparedCuts {
      return {
        any: [
          {
            window: { start: "shifted", end: 1 },
            kind: "inertialize",
            entry: 0,
          },
        ],
      };
    },
  });
}
