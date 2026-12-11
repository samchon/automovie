import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanMovingSupport } from "../../carrier/AutoMovieMotionHumanMovingSupport";
import { INTERRUPTS } from "./INTERRUPTS";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Ride a moving deck while standing on both feet.
 */
export function movingSupportRide(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanMovingSupport.IRide>,
): IAutoMovieMotionHumanPrepared {
  const { carrier, duration, sway }: AutoMovieMotionHumanMovingSupport.IRide = context.params;
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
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
    throw createHumanMotionAbort({
      kind: "base",
      axis: "carrier",
      value: carrier,
      reason: "both feet must enter planted on the named carrier",
      fix: "stage both feet on that carrier before the ride",
    });
  AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "hands" });
  AutoMovieMotionHumanEntry.free(context, { side: "right", axis: "hands" });
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "riding" | "rideEnd" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "riding",
        length: HumanMotionBound.above(
          "duration",
          duration,
          0,
          "s",
        ),
        fixed: true,
      },
    ],
    names: { end: "rideEnd" },
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.stand(context, {
      phases,
      on: carrier,
      ...(sway === undefined ? {} : { sway }),
    }),
    parts: [],
    decisive: "riding",
    family: "rideMovingSupport",
    interrupts: INTERRUPTS,
  });
}
