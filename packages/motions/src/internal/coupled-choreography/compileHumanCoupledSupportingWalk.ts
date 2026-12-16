import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The shared walk followed by the reached holds and any link, with no exit cuts. */
export const compileHumanCoupledSupportingWalk: ReturnType<typeof AutoMovieMotionCompiler.human<"drape" | "walk">> =
  prepareBuiltinMotion<"drape" | "walk">(() =>
    AutoMovieMotionCompiler.human<"drape" | "walk">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      tail: { type: "prepared", index: 0 },
      policy: { interrupts: {} },
    }),
  );
