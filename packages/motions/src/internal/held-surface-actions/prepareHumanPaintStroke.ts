import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { prepareHumanEnteredWithTail } from "../part-composition/prepareHumanEnteredWithTail";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";
import { PAINT_STROKE } from "./PAINT_STROKE";
import type { PaintStrokePhase } from "./PaintStrokePhase";

/**
 * Stage a held brush's paced material stroke.
 *
 * @see https://www.benjaminmoore.com/en-ca/interior-exterior-paints-stains/how-to-advice/painting-101/paint-trim
 */
export function prepareHumanPaintStroke(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IPaintStroke>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { brush, tip, surface, path, seconds }: AutoMovieMotionHumanTasks.IPaintStroke =
    context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<"start" | PaintStrokePhase | "end">, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [{ name: "stroke", length: seconds, fixed: true }],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<"start" | PaintStrokePhase | "end"> = timing.value;
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: brush,
    site: tip,
  };
  const holder: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(
    context,
    effector,
  );
  if (!holder.success)
    return prepareHumanEnteredWithTail<PaintStrokePhase>(context, { clocks: [phases], tails: [[holder]] });
  return PAINT_STROKE(context, {
    clocks: [phases],
    assemblyWarnings: timing.warnings,
    operands: [
      {
        type: "custodyCarry",
        props: {
          prop: brush,
          sides: [holder.value],
          start: "start",
          end: "end",
        },
      },
      {
        type: "traceAlong",
        props: { start: "stroke", end: "end", frame: surface, effector, path },
      },
    ],
  });
}
