import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { HeaderPhase } from "./HeaderPhase";

/**
 * Hold the entered stance and drive the head strike, then send the ball off
 * the forehead in the original context only after an admitted strike.
 * Operands are the head strike, then the launch.
 */
export const prepareHeaderLaunch: ReturnType<typeof AutoMovieMotionCompiler.human<HeaderPhase, "ready" | "relax">> =
  prepareBuiltinMotion<HeaderPhase, "ready" | "relax">(() =>
    AutoMovieMotionCompiler.human<HeaderPhase, "ready" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "trunkHead", index: 0 },
        { type: "input", operation: "custodyStrike", index: 1, requires: [1] },
      ],
      policy: { family: "header", decisive: "stroke", interrupts: {} },
    }),
  );
