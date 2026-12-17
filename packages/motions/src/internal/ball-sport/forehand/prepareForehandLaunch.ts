import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { ForehandPhase } from "./ForehandPhase";

/**
 * Publish the prepared stance and racket stroke and keep the racket in hand,
 * then return the ball off the face in the original context only after an
 * admitted stroke. Operands are the carry, then the return.
 */
export const prepareForehandLaunch: ReturnType<typeof AutoMovieMotionCompiler.human<ForehandPhase, "ready" | "relax">> =
  prepareBuiltinMotion<ForehandPhase, "ready" | "relax">(() =>
    AutoMovieMotionCompiler.human<ForehandPhase, "ready" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "input", operation: "custodyCarry", index: 0 },
        { type: "input", operation: "custodyStrike", index: 1, requires: [1] },
      ],
      policy: { family: "forehand", decisive: "stroke", interrupts: {} },
    }),
  );
