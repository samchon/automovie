import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";
import { prepareHumanEnteredWithTail } from "../part-composition/prepareHumanEnteredWithTail";
import { HOE_STROKE } from "./HOE_STROKE";
import type { HoeStrokePhase } from "./HoeStrokePhase";

/**
 * Stage a hoe's lowering, working pull and return above the bed.
 *
 * @see https://extension.umn.edu/gardening-minnesota/controlling-weeds-home-gardens
 */
export function prepareHumanHoeStroke(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IHoeBed>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    hoe, blade, bed, raised, bite, pullEnd, lifted, lowerSeconds,
    pullSeconds, liftSeconds,
  }: AutoMovieMotionHumanTasks.IHoeBed = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    HoeStrokePhase | "start" | "end"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "lower", length: lowerSeconds, fixed: true, event: false },
        { name: "bite", length: pullSeconds, fixed: true },
        { name: "pullEnd", length: liftSeconds, fixed: true },
        { name: "lifted", length: 0, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<HoeStrokePhase | "start" | "end"> = timing.value;
  const ratio: (time: number) => number = phases.linear("start", "end");
  const effector: IAutoMovieMotionHumanEffectorHeld = {
    type: "held",
    prop: hoe,
    site: blade,
  };
  const holder: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(
    context,
    effector,
  );
  if (!holder.success)
    return prepareHumanEnteredWithTail<HoeStrokePhase>(context, { clocks: [phases], tails: [[holder]] });
  return HOE_STROKE(context, {
    clocks: [phases],
    assemblyWarnings: timing.warnings,
    operands: [
      {
        type: "custodyCarry",
        props: { prop: hoe, sides: [holder.value], start: "start", end: "end" },
      },
      {
        type: "traceAlong",
        // The draw's shares are read only once the hoe is held.
        get props(): IAutoMovieMotionHumanPartTraceAlong<HoeStrokePhase | "start" | "end">["props"] {
          return {
            start: "start",
            end: "end",
            frame: bed,
            effector,
            path: { type: "polyline", points: [raised, bite, pullEnd, lifted] },
            ratios: [
              0,
              ratio(phases.time("bite")),
              ratio(phases.time("pullEnd")),
              1,
            ],
          };
        },
      },
    ],
  });
}
