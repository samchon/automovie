import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HeldClosurePhase } from "./HeldClosurePhase";

/** The vessel stays carried while the closure moves independently. */
export const HELD_CLOSURE: ReturnType<typeof AutoMovieMotionCompiler.human<HeldClosurePhase>> =
  prepareBuiltinMotion<HeldClosurePhase>(() =>
    AutoMovieMotionCompiler.human<HeldClosurePhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "custodyMove", index: 1 },
      ],
      policy: { decisive: "opened" },
    }),
  );
