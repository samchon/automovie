import { AutoMovieMotionCompiler } from "../../compiler/AutoMovieMotionCompiler";

/** Type over the entered support. The presses publish their own events. */
export const EVERYDAY_TYPE_TEXT: ReturnType<
  typeof AutoMovieMotionCompiler.human<"typing", "relax">
> = AutoMovieMotionCompiler.human<"typing", "relax">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "pressSites", index: 0 }],
    policy: { decisive: "relax" },
  });
