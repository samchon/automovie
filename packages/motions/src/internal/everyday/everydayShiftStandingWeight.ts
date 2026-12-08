import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanShiftStandingWeight,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { SHIFT_TRANSFER } from "./SHIFT_TRANSFER";

/**
 * Shift the weight sideways with both feet planted: the hips travel `by`
 * metres toward the performer's left (negative, the right) with the trunk
 * upright, hold, and return when a return time is given.
 */
export function everydayShiftStandingWeight(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanShiftStandingWeight>,
): IAutoMovieMotionHumanPrepared {
  const { by, duration, hold = 0, returnDuration: returnSeconds } = context.params;
  AutoMovieMotionHumanRefusal.Bound.above("by", Math.abs(by), 0, "m");
  if (duration !== undefined)
    AutoMovieMotionHumanRefusal.Bound.above("duration", duration, 0, "s");
  AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
  if (returnSeconds !== undefined)
    AutoMovieMotionHumanRefusal.Bound.above(
      "returnSeconds",
      returnSeconds,
      0,
      "s",
    );
  const shift: ReturnType<typeof AutoMovieMotionHumanBalance.lateralShift> =
    AutoMovieMotionHumanBalance.lateralShift(context, by);
  const transfer: IAutoMovieMotionHumanPhases.Length = duration ?? {
    type: "range",
    range: SHIFT_TRANSFER,
  };
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "transfer" | "shifted" | "release" | "end" | "returned"
  > = AutoMovieMotionHumanPhases.sequence<
    "transfer" | "shifted" | "release",
    "returned"
  >(context, {
    ...(returnSeconds === undefined ? {} : { names: { end: "returned" } }),
    phases: [
      { name: "transfer", length: transfer, fixed: true, event: false },
      { name: "shifted", length: hold, still: true },
      ...(returnSeconds === undefined
        ? []
        : [{ name: "release" as const, length: returnSeconds, fixed: true }]),
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: {
      any: [
        {
          window: { start: "shifted", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
    },
    // The planted legs carry the shift, leaving the arms, hands and head to
    // overlays.
    yields: [
      "head",
      "leftHand",
      "rightHand",
      "leftArm",
      "rightArm",
      "trunkTurn",
    ],
    phases,
    base: AutoMovieMotionHumanBase.stand(context, { phases }),
    decisive: "shifted",
    parts: [
      AutoMovieMotionHumanTrunk.lean(context, {
        phases,
        start: "start",
        end: "end",
        rise: AutoMovieMotionHumanPhases.span(phases, "start", "shifted"),
        fall:
          returnSeconds === undefined
            ? 0
            : AutoMovieMotionHumanPhases.span(phases, "release", "end"),
        ...shift,
      }),
    ],
  });
}
