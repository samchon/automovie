import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/** Walk a route, with the hands on a carrier's handles over that walk. */
export const CARRIER_WALK: ReturnType<
  typeof AutoMovieMotionCompiler.human<string, string>
> = AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "travel", index: 0 },
    parts: [{ type: "inputs", index: 0, over: [0] }],
    policy: {},
  });
