import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import type { CarryPhase } from "./CarryPhase";

/** Both hands move one prop, with the steps that bring the body along. */
export const RIGID_CARRY: ReturnType<
  typeof AutoMovieMotionCompiler.human<CarryPhase>
> = AutoMovieMotionCompiler.human<CarryPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: { decisive: "arrive" },
  });
