import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { KnockdownInstant } from "./KnockdownInstant";

/** Lie down along the bound route on the live clock and stay down for the count. */
export const KNOCKDOWN_DESCENT: ReturnType<typeof AutoMovieMotionCompiler.human<KnockdownInstant>> =
  prepareBuiltinMotion<KnockdownInstant>(() =>
    AutoMovieMotionCompiler.human<KnockdownInstant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "lieDown", index: 0 },
      parts: [],
      policy: {
        physical: true,
        // A knocked-down performer stays down for the count.
        interrupts: {},
        decisive: "seated",
      },
    }),
  );
