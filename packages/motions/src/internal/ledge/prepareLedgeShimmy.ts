import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { ShimmyInstant } from "./ShimmyInstant";

export const prepareLedgeShimmy: ReturnType<typeof AutoMovieMotionCompiler.human<ShimmyInstant>> = prepareBuiltinMotion<ShimmyInstant>(
  () =>
    AutoMovieMotionCompiler.human<ShimmyInstant>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: { family: "ledgeShimmy", decisive: "arrived" },
    }),
);
