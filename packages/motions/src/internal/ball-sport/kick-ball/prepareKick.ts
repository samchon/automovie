import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { KickPhase } from "./KickPhase";

/**
 * Publish the prepared stance, support crouch and leg strike, with no launch
 * speed to send the ball.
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
      policy: { family: "kickBall", decisive: "stroke", interrupts: {} },
    }),
  );
