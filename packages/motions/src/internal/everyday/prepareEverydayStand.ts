import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * A quiet stand bound from its operand on the occurrence's clock. Each
 * occurrence binds its yields and cuts.
 */
export const prepareEverydayStand: ReturnType<
  typeof AutoMovieMotionCompiler.human<"settling" | "settled">
> = prepareBuiltinMotion<"settling" | "settled">(() =>
  AutoMovieMotionCompiler.human<"settling" | "settled">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "input", operation: "stand", index: 0 },
    parts: [],
    policy: {},
  }),
);
