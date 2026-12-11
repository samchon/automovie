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
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanMovingSupport } from "../../carrier/AutoMovieMotionHumanMovingSupport";
import { admitHumanEntryBase } from "../action-entry/requireHumanEntryBase";
import { admitHumanEntryFreeHand } from "../action-entry/requireHumanEntryFreeHand";
import { admitHumanEntryPlanted } from "../action-entry/requireHumanEntryPlanted";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { createHumanRangeRefusal } from "../human-refusal-diagnostics/createHumanRangeRefusal";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import type { IHumanMotionAbortProps } from "../human-refusal-diagnostics/IHumanMotionAbortProps";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { INTERRUPTS } from "./INTERRUPTS";

/**
 * Ride a moving deck while standing on both feet.
 */
export function movingSupportRide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanMovingSupport.IRide>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { carrier, duration, sway }: AutoMovieMotionHumanMovingSupport.IRide = context.params;
  const stood: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(context, ["standing"]);
  if (!stood.success) return stood;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(context);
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
    const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(context, { side, axis: "hands" });
    if (!free.success) return free;
  }
  if (!(duration > 0))
    return createHumanRangeRefusal("duration", duration, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s",
    }, (finding: IHumanMotionAbortProps): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> =>
      humanValidationFailure(context, [finding]));
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "riding" | "rideEnd" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "riding",
        length: duration,
        fixed: true,
      },
    ],
    names: { end: "rideEnd" },
  });
  const support: IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> = readHumanValidation(context,
    (): IAutoMovieMotionHumanPreparedPart => AutoMovieMotionHumanBase.stand(context, {
      phases,
      on: carrier,
      ...(sway === undefined ? {} : { sway }),
    }));
  return prepareHumanSupportedAction(context, phases, support,
    (base: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases, base, parts: [], decisive: "riding",
        family: "rideMovingSupport", interrupts: INTERRUPTS,
      }));
}
