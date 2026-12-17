import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { SlipRingPhase } from "./SlipRingPhase";

/**
 * Steady the partner's forearm, then wear the held ring on the finger, over
 * the entered support on the measured clock.
 */
export const prepareSlipRingWear: ReturnType<typeof AutoMovieMotionCompiler.human<SlipRingPhase, "ready">> =
  prepareBuiltinMotion<SlipRingPhase, "ready">(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<SlipRingPhase, "ready">> =>
      AutoMovieMotionCompiler.human<SlipRingPhase, "ready">({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [
          { type: "input", operation: "reachArm", index: 0 },
          { type: "input", operation: "custodyPlace", index: 1 },
        ],
        policy: { family: "slipRing", interrupts: {}, decisive: "strokeEnd" },
      }),
  );
