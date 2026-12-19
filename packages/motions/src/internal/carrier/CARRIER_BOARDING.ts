import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/** Step both feet onto another support. */
export const CARRIER_BOARDING: ReturnType<
  typeof AutoMovieMotionCompiler.human<string>
> = AutoMovieMotionCompiler.human<string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "board", index: 0 },
    parts: [],
    policy: { family: "supportTransfer" },
  });
