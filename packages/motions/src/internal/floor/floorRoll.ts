import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanRoll,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { compileFloorRoll } from "./compileFloorRoll";

/**
 * Roll over the floor, forward or backward, from a crouch back to a crouch.
 */
export function floorRoll(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRoll.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const figures: IAutoMovieMotionHumanBase.IRollTuck = AutoMovieMotionHumanBase.rollTuck();
  const crouch: IAutoMovieMotionHumanVariation.IRange = {
    key: "roll.crouch",
    novice: figures.CROUCH,
    elite: figures.CROUCH,
    unit: "s",
    source: {
      type: "provisional",
      missing: "crouch and rise timing in floor rolls",
    },
    axis: "timing",
    scatter: [0.12, 0.05],
  };
  const [half] = AutoMovieMotionHumanPhases.partition(
    figures.TURN,
    [0.5],
  );
  const turn: IAutoMovieMotionHumanVariation.IRange = {
    key: "roll.turn",
    novice: half,
    elite: half,
    unit: "s",
    source: {
      type: "provisional",
      missing: "turn timing in forward and backward floor rolls",
    },
    axis: "timing",
    scatter: [0.12, 0.05],
  };
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"crouching" | "tucked" | "over" | "rolled" | "risen">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        {
          name: "crouching",
          length: { type: "range", range: crouch },
          event: false,
          fixed: true,
        },
        { name: "tucked", length: { type: "range", range: turn }, fixed: true },
        { name: "over", length: { type: "range", range: turn }, fixed: true },
        {
          name: "rolled",
          length: { type: "range", range: crouch },
          fixed: true,
        },
        { name: "risen", length: 0 },
      ],
    });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  return withContactWarnings(compileFloorRoll(context, {
    interrupts: {
      any: [{ window: { start: "risen", end: 1 }, kind: "inertialize", entry: 0 }],
    },
    clocks: [phases],
    operands: [{
      type: "roll",
      props: {
        start: "start",
        tucked: "tucked",
        rolled: "rolled",
        risen: "risen",
        ...(context.params.direction === undefined
          ? {}
          : { direction: context.params.direction }),
      },
    }],
  }), clock);
}
