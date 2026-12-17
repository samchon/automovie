import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { AscentInstant } from "./AscentInstant";

export const prepareAscent: ReturnType<typeof AutoMovieMotionCompiler.human<AscentInstant>> = prepareBuiltinMotion<AscentInstant>(
  () =>
    AutoMovieMotionCompiler.human<AscentInstant>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: { decisive: "bothFeetDown" },
    }),
);
