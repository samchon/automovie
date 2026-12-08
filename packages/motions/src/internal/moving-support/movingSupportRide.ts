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
import { AutoMovieMotionHumanRefusal } from "../../law/index";
import { INTERRUPTS } from "./INTERRUPTS";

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
    throw new AutoMovieMotionHumanRefusal({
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
        length: AutoMovieMotionHumanRefusal.Bound.above(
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
