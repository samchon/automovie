import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Type over the entered support. The presses publish their own events. */
export const EVERYDAY_TYPE_TEXT: ReturnType<
  typeof AutoMovieMotionCompiler.human<"typing">
> = prepareBuiltinMotion<"typing">(() =>
  AutoMovieMotionCompiler.human<"typing">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "pressSites", index: 0 }],
    policy: {},
  }),
);
