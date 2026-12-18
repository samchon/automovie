import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { INTERRUPTS } from "../moving-support/INTERRUPTS";
import { HUMAN_SURFACE_YIELDS } from "../ground-contact/surface-motion/HUMAN_SURFACE_YIELDS";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Stand on a carrier that moves. */
export const CARRIER_STAND: ReturnType<
  typeof AutoMovieMotionCompiler.human<"riding", "rideEnd">
> = prepareBuiltinMotion<"riding", "rideEnd">(() =>
  AutoMovieMotionCompiler.human<"riding", "rideEnd">({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "stand", index: 0 },
    parts: [],
    policy: {
      decisive: "riding",
      family: "rideMovingSupport",
      interrupts: INTERRUPTS,
      yields: HUMAN_SURFACE_YIELDS,
    },
  }),
);
