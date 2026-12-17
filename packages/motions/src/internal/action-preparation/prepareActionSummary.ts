import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Play a prepared plan on its reduced summary, followed by the bound tail.
 *
 * The occurrence binds the end and events, the family, cuts, yields and
 * decision, and any failed timing as a tail outcome after the base.
 */
export const prepareActionSummary: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "summary", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      tail: { type: "prepared", index: 0 },
      policy: {},
    }),
  );
