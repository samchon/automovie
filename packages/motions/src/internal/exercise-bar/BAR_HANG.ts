import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The bar set's hang alone, on its stance clock with the set's cuts. */
export const BAR_HANG: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = prepareBuiltinMotion<string>(
  () =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "hang", index: 0 },
      parts: [],
      policy: {},
    }),
);
