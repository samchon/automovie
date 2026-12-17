import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { KneelingInstant } from "../base/KneelingInstant";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { KNEEL_INTERRUPTS } from "./KNEEL_INTERRUPTS";

/** Kneel, hold and rise when asked, leaving the upper body to overlays. */
export const EVERYDAY_KNEEL: ReturnType<
  typeof AutoMovieMotionCompiler.human<KneelingInstant>
> = prepareBuiltinMotion<KneelingInstant>(() =>
  AutoMovieMotionCompiler.human<KneelingInstant>({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "support", index: 0 },
    parts: [{ type: "inputs", index: 0 }],
    policy: {
      decisive: "settled",
      interrupts: KNEEL_INTERRUPTS,
      yields: UPPER_BODY_YIELDS,
    },
  }),
);
