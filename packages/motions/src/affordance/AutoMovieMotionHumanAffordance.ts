import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanGrip } from "../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { operate as operating } from "./internal/operate";

/** Action templates that work an object's affordances. */
export namespace AutoMovieMotionHumanAffordance {
  /**
   * Work a mechanism with the chosen hand, then recover.
   *
   * The mechanism sets the hand's path and the timing of the approach, stroke
   * and return. Each driven part keeps its final travel after release.
   *
   * @param context The performer, mechanism, hand and optional balance request.
   * @returns The prepared operation with its contacts and articulation drives.
   * @throws {AutoMovieMotionHumanRefusal} When the mechanism or reach cannot
   *   admit the requested operation.
   * @mechanics delegated
   */
  export function operate(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const motion: IAutoMovieMotionHumanGrip.IOperation =
      AutoMovieMotionHumanGrip.operate(context, context.params);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "operate", length: motion.end, fixed: true, event: false },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: motion,
      parts: [],
      interrupts: operating.interrupts,
      overlay: operating.overlay,
      balance: operating.balance,
      ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
    });
  }
}
