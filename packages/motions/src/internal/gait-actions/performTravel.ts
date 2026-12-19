import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanTimedOperation,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";

/** Carry the body along a travel on the travel's own clock. */
export function performTravel(
  context: IAutoMovieMotionHumanActionContext,
  travel: IAutoMovieMotionHumanTimedOperation<
    "travel",
    IAutoMovieMotionHumanPartTravel<"start" | "end">
  >,
  interrupts: IAutoMovieMotionHumanBinding["interrupts"],
): ReturnType<typeof prepare> {
  return prepare(context, {
    timing: travel.clock,
    operands: [travel.operation],
    interrupts,
    yields: GAIT_YIELDS,
  });
}

const prepare: ReturnType<typeof AutoMovieMotionCompiler.human<"travel">> =
  AutoMovieMotionCompiler.human<"travel">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "travel", index: 0 },
    parts: [],
    policy: { decisive: "arrive" },
  });
