import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Both draped arms reach their holds over the shared walk, with no exit cuts. */
export const compileHumanCoupledSupportedWalk: ReturnType<typeof AutoMovieMotionCompiler.human<"drape" | "walk">> =
  prepareBuiltinMotion<"drape" | "walk">(() =>
    AutoMovieMotionCompiler.human<"drape" | "walk">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [{ type: "input", operation: "reachBoth", index: 0 }],
      policy: { interrupts: {} },
    }),
  );
