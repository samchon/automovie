import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** A swipe over its support, decisive as the touch lifts. Each occurrence binds its cuts. */
export const prepareTouchscreenSwipe: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "touchIn" | "touchOut" | "withdrawn">
> = prepareBuiltinMotion<"approach" | "touchIn" | "touchOut" | "withdrawn">(() =>
  AutoMovieMotionCompiler.human<"approach" | "touchIn" | "touchOut" | "withdrawn">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "traceSwipe", index: 0 }],
    policy: { decisive: "touchOut" },
  }),
);
