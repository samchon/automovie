import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { CarryPhase } from "./CarryPhase";

/** Both hands move one prop, with the steps that bring the body along. */
export const RIGID_CARRY: ReturnType<
  typeof AutoMovieMotionCompiler.human<CarryPhase>
> = prepareBuiltinMotion<CarryPhase>(() =>
  AutoMovieMotionCompiler.human<CarryPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: { decisive: "arrive" },
  }),
);
