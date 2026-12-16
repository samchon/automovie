import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { KickPhase } from "./KickPhase";

/**
 * Publish the prepared stance, support crouch and leg strike, then send the
 * ball off the instep in the original context only after an admitted strike.
 * The operand is the launch.
 */
export const prepareKickLaunch: ReturnType<typeof AutoMovieMotionCompiler.human<KickPhase, "ready" | "relax">> =
  prepareBuiltinMotion<KickPhase, "ready" | "relax">(() =>
    AutoMovieMotionCompiler.human<KickPhase, "ready" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "prepared", index: 2 },
        { type: "input", operation: "custodyStrike", index: 0, requires: [2] },
      ],
      policy: { family: "kickBall", decisive: "stroke", interrupts: {} },
    }),
  );
