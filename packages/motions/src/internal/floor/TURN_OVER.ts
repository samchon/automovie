import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The lying base with the bound quarter-turn keys on the admitted clock; each occurrence supplies its decisive destination and cuts. */
export const TURN_OVER: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "lie" },
        parts: [{ type: "input", operation: "poseKeys", index: 0 }],
        policy: {},
      }),
  );
