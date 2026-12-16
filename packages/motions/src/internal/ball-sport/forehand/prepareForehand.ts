import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { ForehandPhase } from "./ForehandPhase";

/**
 * Publish the prepared stance and racket stroke, keep the racket in hand,
 * then the return read only after an admitted stroke with a launch speed.
 */
export const prepareForehand: ReturnType<typeof AutoMovieMotionCompiler.human<ForehandPhase, "ready" | "relax">> =
  prepareBuiltinMotion<ForehandPhase, "ready" | "relax">(() =>
    AutoMovieMotionCompiler.human<ForehandPhase, "ready" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "input", operation: "custodyCarry", index: 0 },
      ],
      tail: { type: "prepared", index: 0 },
      policy: { family: "forehand", decisive: "stroke", interrupts: {} },
    }),
  );
