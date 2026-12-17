import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HandstandInstant } from "./HandstandInstant";

/**
 * Fit the hand and foot stances on the bound clock, leaving the head free and
 * deciding once inverted. A refused fit keeps its playable prefix only.
 */
export const prepareHandstandSupport: ReturnType<typeof AutoMovieMotionCompiler.human<HandstandInstant>> =
  prepareBuiltinMotion<HandstandInstant>(() =>
    AutoMovieMotionCompiler.human<HandstandInstant>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "stanceSupport", index: 0 },
      parts: [],
      policy: { family: "gymnastics", yields: ["head"], decisive: "inverted" },
    }),
  );
