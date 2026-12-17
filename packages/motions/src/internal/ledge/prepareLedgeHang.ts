import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

export const prepareLedgeHang: ReturnType<typeof AutoMovieMotionCompiler.human<"hanging">> = prepareBuiltinMotion<"hanging">(
  () =>
    AutoMovieMotionCompiler.human<"hanging">({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: { family: "ledgeHang", decisive: "hanging" },
    }),
);
