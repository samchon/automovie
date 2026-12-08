import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";
import { prepareRepeatGripCut } from "../prop-custody/prepareRepeatGripCut";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";

/**
 * Stage a held brush's paced material stroke.
 *
 * @see https://www.benjaminmoore.com/en-ca/interior-exterior-paints-stains/how-to-advice/painting-101/paint-trim
 */
export function prepareHumanPaintStroke(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IPaintStroke>,
): IAutoMovieMotionHumanPrepared {
  const { brush, tip, surface, path, seconds }: AutoMovieMotionHumanTasks.IPaintStroke =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "stroke" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "stroke", length: seconds, fixed: true }],
    });
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: brush,
    site: tip,
  };
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      // The hand that holds the brush keeps it through the stroke.
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: brush,
        sides: [humanStrokeSideOf(context, effector)],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "stroke",
        end: "end",
        frame: surface,
        effector,
        path,
      }),
    ],
    decisive: "stroke",
    family: "paintStroke",
    interrupts: prepareRepeatGripCut("paintStroke"),
  });
}
