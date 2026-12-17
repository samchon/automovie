import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SlipRingPhase } from "./slip-ring/SlipRingPhase";

/** Steady the partner's forearm and slide the held ring onto the finger. */
export const SLIP_RING: ReturnType<
  typeof AutoMovieMotionCompiler.human<SlipRingPhase, "ready">
> = prepareBuiltinMotion<SlipRingPhase, "ready">(() =>
  AutoMovieMotionCompiler.human<SlipRingPhase, "ready">({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "reachArm", index: 0 },
      { type: "input", operation: "custodyPlace", index: 1 },
    ],
    policy: { family: "slipRing", interrupts: {}, decisive: "strokeEnd" },
  }),
);
