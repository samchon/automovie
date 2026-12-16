import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * The leaning support alone carries the act, decisive at contact. Each
 * occurrence binds the support operand and its cuts.
 */
export const prepareLeanSupport: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "contact" | "release">
> = prepareBuiltinMotion<"approach" | "contact" | "release">(() =>
  AutoMovieMotionCompiler.human<"approach" | "contact" | "release">({
    type: "human",
    timing: { type: "supported", index: 0 },
    base: { type: "input", operation: "support", index: 0 },
    parts: [],
    policy: { decisive: "contact" },
  }),
);
