import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { HeaderPhase } from "./HeaderPhase";

/**
 * Hold the entered stance and drive the head strike, with no launch speed to
 * send the ball. The operand is the head strike.
 */
export const prepareHeader: ReturnType<typeof AutoMovieMotionCompiler.human<HeaderPhase, "ready" | "relax">> =
  prepareBuiltinMotion<HeaderPhase, "ready" | "relax">(() =>
    AutoMovieMotionCompiler.human<HeaderPhase, "ready" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "trunkHead", index: 0 }],
      policy: { family: "header", decisive: "stroke", interrupts: {} },
    }),
  );
