import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Bind the anticipated contact to the paced step. */
export const prepareBraceStance: ReturnType<typeof prepareBuiltinMotion<"prepare" | "set">> =
  prepareBuiltinMotion<"prepare" | "set">(() =>
    AutoMovieMotionCompiler.human<"prepare" | "set">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "brace", index: 0 },
      parts: [],
      policy: {},
    }),
  );
