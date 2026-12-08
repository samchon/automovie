import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRepeat } from "../../authoring/AutoMovieMotionHumanRepeat";
import type { AutoMovieMotionHumanExpression } from "../../everyday/AutoMovieMotionHumanExpression";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { RECOVERY_CUTS } from "./RECOVERY_CUTS";
import { ROLL_BONES } from "./ROLL_BONES";

/**
 * Roll the neck or both shoulders over the entry posture.
 *
 * Each orbit uses a quarter of the default clinical flexion and
 * abduction ranges, the historical self-action's provisional excursion.
 * The default is two one-second orbits. The repeat command varies their
 * peaks inside the roll window and returns the joints to the underlying
 * posture at each join. A cut to stand or gesture opens at recovery.
 *
 * @param context The entry posture and selected roll.
 * @returns The roll window, its seeded peak cues and recovery cut.
 * @throws {AutoMovieMotionHumanRefusal} If the repetition count is not a
 *   positive integer.
 */
export function planHumanSelfAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpression.IRoll>,
): IAutoMovieMotionHumanPrepared {
  const { kind, manner }: AutoMovieMotionHumanExpression.IRoll = context.params;
  const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
    "count",
    context.params.count ?? 2,
  );
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "prepare" | "strokeStart" | "strokeEnd" | "recover" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    ...(manner === undefined ? {} : { manner }),
    phases: [
      { name: "prepare", length: 0.4, event: false },
      { name: "strokeStart", length: count },
      { name: "strokeEnd", length: 0.15, still: true },
      { name: "recover", length: 0.4 },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    family: "selfAction",
    decisive: "strokeStart",
    interrupts: RECOVERY_CUTS,
    overlay: true,
    parts: [
      AutoMovieMotionHumanRepeat.of(context, {
        phases,
        count,
        start: "strokeStart",
        end: "strokeEnd",
        events: "rollPeak",
        stroke: AutoMovieMotionHumanRepeat.jointOrbit({
          bones: ROLL_BONES[kind],
          flexion: 0.25,
          abduction: 0.25,
        }),
      }),
    ],
  });
}
