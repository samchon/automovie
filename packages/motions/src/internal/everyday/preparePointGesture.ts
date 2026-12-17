import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** A point over its support, decisive at the point. Each occurrence binds its cuts. */
export const preparePointGesture: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "point">
> = prepareBuiltinMotion<"approach" | "point">(() =>
  AutoMovieMotionCompiler.human<"approach" | "point">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "reachPoint", index: 0 }],
    policy: { decisive: "point" },
  }),
);
