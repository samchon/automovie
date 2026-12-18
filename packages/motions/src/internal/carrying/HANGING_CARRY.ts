import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Loads come down to hang from the arms and stay there. The arms yield at any time. */
export const HANGING_CARRY: ReturnType<
  typeof AutoMovieMotionCompiler.human<"settle" | "settled">
> = prepareBuiltinMotion<"settle" | "settled">(() =>
  AutoMovieMotionCompiler.human<"settle" | "settled">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "settled",
      interrupts: {
        any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
    },
  }),
);
