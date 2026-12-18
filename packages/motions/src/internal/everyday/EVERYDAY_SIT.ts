import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { SIT_INTERRUPTS } from "./SIT_INTERRUPTS";

/** Sit down and stay seated, leaving the upper body to overlays. */
export const EVERYDAY_SIT: ReturnType<
  typeof AutoMovieMotionCompiler.human<
    "descent" | "forward" | "seatContact" | "seated" | "crossed"
  >
> = prepareBuiltinMotion<
  "descent" | "forward" | "seatContact" | "seated" | "crossed"
>(() =>
  AutoMovieMotionCompiler.human<
    "descent" | "forward" | "seatContact" | "seated" | "crossed"
  >({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "support", index: 0 },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "seatContact",
      interrupts: SIT_INTERRUPTS,
      yields: UPPER_BODY_YIELDS,
    },
  }),
);
