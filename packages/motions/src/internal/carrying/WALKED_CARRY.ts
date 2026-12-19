import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";
import type { CarryPhase } from "./CarryPhase";

/** Both hands bring one prop to its arrival over the steps that carry the body there. */
export const WALKED_CARRY: ReturnType<
  typeof AutoMovieMotionCompiler.human<CarryPhase>
> = AutoMovieMotionCompiler.human<CarryPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0, chained: true }],
    policy: { decisive: "arrive" },
  });
