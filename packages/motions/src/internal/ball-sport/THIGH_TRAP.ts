import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Receive on the support, then strike the ball off the thigh over the
 * support only once it is admitted. Operands are the support, then the strike.
 */
export const THIGH_TRAP: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
  prepareBuiltinMotion<string>(() =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "input", operation: "support", index: 0 },
      parts: [
        { type: "input", operation: "custodyStrike", index: 1, over: [0] },
      ],
      policy: { family: "thighTrap", decisive: "trap" },
    }),
  );
