import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanSit, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { interrupts as sitInterrupts } from "../seated-placement/sit/interrupts";

/**
 * Sit on the declared seat and hold the resulting posture.
 */
export function everydaySit(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
): IAutoMovieMotionHumanPrepared {
  const seating: IAutoMovieMotionHumanBase.IPreparedSeating =
    AutoMovieMotionHumanBase.prepareSeating(context, context.params);
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "sit", length: seating.end, fixed: true, event: false },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: { ...phases, events: () => [] },
    base: seating.part,
    parts: [],
    interrupts: sitInterrupts,
    ...(seating.decisive === undefined ? {} : { decisive: seating.decisive }),
  });
}
