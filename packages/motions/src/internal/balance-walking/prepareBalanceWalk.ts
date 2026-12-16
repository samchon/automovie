import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** An optional carried pole after the admitted beam support. */
export const prepareBalanceWalk: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>((): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      each: { index: 0, operations: ["custodyCarry"] },
      policy: {},
    }),
  );
