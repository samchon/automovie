import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";

/** The prepared hang followed by the course defaults and each hand's closing, as a ladder climb. */
export const CLIMB_LADDER: ReturnType<typeof AutoMovieMotionCompiler.human<string>> = prepareBuiltinMotion<string>(
  () =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "hang", index: 0 },
      parts: [{ type: "prepared", index: 0 }],
      each: { index: 0, operations: ["handClose"] },
      policy: { family: "climbLadder" },
    }),
);
