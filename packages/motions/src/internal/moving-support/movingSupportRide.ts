import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanMovingSupport } from "../../templates/carrier/AutoMovieMotionHumanMovingSupport";
import { readHumanEntrySupport } from "../action-entry/readHumanEntrySupport";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { prepareStandPart } from "../foot-support/prepareStandPart";
import { HUMAN_SURFACE_YIELDS } from "../ground-contact/surface-motion/HUMAN_SURFACE_YIELDS";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";
import { createHumanRangeRefusal } from "../human-refusal-diagnostics/createHumanRangeRefusal";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { INTERRUPTS } from "./INTERRUPTS";

/**
 * Ride a moving deck while standing on both feet.
 */
export function movingSupportRide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanMovingSupport.IRide>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { carrier, duration, sway }: AutoMovieMotionHumanMovingSupport.IRide = context.params;
  const stood: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!stood.success) return stood;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const left: IAutoMovieMotionHumanEntryState.ISupport | null =
    AutoMovieMotionHumanEntry.support(context, "leftFoot");
  const right: IAutoMovieMotionHumanEntryState.ISupport | null =
    AutoMovieMotionHumanEntry.support(context, "rightFoot");
  if (
    left?.support.kind !== "prop" ||
    right?.support.kind !== "prop" ||
    left.kind !== "plant" ||
    right.kind !== "plant" ||
    left.support.subject !== carrier ||
    right.support.subject !== carrier
  )
    return humanValidationFailure(context, [{
      kind: "base",
      axis: "carrier",
      value: carrier,
      reason: "both feet must enter planted on the named carrier",
      fix: "stage both feet on that carrier before the ride",
    }], 0, context.entry.posture.root);
  for (const side of ["left", "right"] as const) {
    const borne: IAutoMovieMotionHumanEntryState.ISupport | null =
      readHumanEntrySupport(context, `${side}Hand`);
    if (borne !== null)
      return refuseHumanMotion({
        kind: "affordance",
        axis: "hands",
        value: `${side}Hand`,
        reason: `the ${side} hand bears on a support as the act starts`,
        fix: `release the ${side} hand from its support before the ride`,
      }, context.entry.time);
  }
  if (!(duration > 0))
    return createHumanRangeRefusal("duration", duration, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s",
    }, (finding: IHumanMotionAbortProps): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> =>
      humanValidationFailure(context, [finding]));
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"riding", "rideEnd">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        {
          name: "riding",
          length: duration,
          fixed: true,
        },
      ],
      names: { end: "rideEnd" },
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "riding" | "rideEnd" | "end"> = clock.value;
  const support: ReturnType<typeof prepareStandPart> = prepareStandPart(
    context,
    {
      end: phases.end,
      on: carrier,
      ...(sway === undefined ? {} : { sway }),
    },
  );
  return prepareHumanSupportedAction(
    context,
    phases,
    clock.warnings === undefined
      ? support
      : {
          ...support,
          warnings: [...clock.warnings, ...(support.warnings ?? [])],
        },
    (base: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base,
        parts: [],
        decisive: "riding",
        family: "rideMovingSupport",
        interrupts: INTERRUPTS,
        yields: HUMAN_SURFACE_YIELDS,
      }),
  );
}
