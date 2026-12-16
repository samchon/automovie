import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { KickPhase } from "./KickPhase";

/**
 * Publish the prepared stance, support crouch and leg strike, then the kicked
 * ball read only after an admitted strike with a launch speed.
 */
export const prepareKick: ReturnType<typeof AutoMovieMotionCompiler.human<KickPhase, "ready" | "relax">> =
  prepareBuiltinMotion<KickPhase, "ready" | "relax">(() =>
    AutoMovieMotionCompiler.human<KickPhase, "ready" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "prepared", index: 2 },
      ],
      tail: { type: "prepared", index: 0 },
      policy: { family: "kickBall", decisive: "stroke", interrupts: {} },
    }),
  );
