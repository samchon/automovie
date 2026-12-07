import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWalkParams,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanStep } from "../../authoring/AutoMovieMotionHumanStep";

/** Prepare the authored walk with its footfalls, cuts and available overlays. */
export function prepareHumanWalkAction(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkParams>,
): IAutoMovieMotionHumanPrepared {
  const { phases, base }: IAutoMovieMotionHumanStep.IPreparedWalk =
    AutoMovieMotionHumanStep.prepareWalk(context, context.params);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "stand", window: "anytime", blend: "deliberate" },
        { target: "walk", window: "anytime", blend: "deliberate" },
        { target: "run", window: "anytime", blend: "deliberate" },
        { target: "approach", window: "anytime", blend: "deliberate" },
        { target: "jump", window: "anytime", blend: 0.15 },
        { target: "look", window: { start: 1, end: 1 }, blend: "deliberate" },
        {
          target: "gesture",
          window: { start: 1, end: 1 },
          blend: "deliberate",
        },
        { target: "rest", window: { start: 1, end: 1 }, blend: "deliberate" },
        { target: "sit", window: { start: 1, end: 1 }, blend: "deliberate" },
      ],
    }),
    yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
    phases,
    base,
    parts: [],
  });
}
