import type {
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanStage,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { BoxOutInstant } from "./BoxOutInstant";
import type { BoxOutPhase } from "./BoxOutPhase";

/**
 * Crouch over the entered feet, aim the optional gaze from the crouch, then
 * bar both arms from the crouch. Index by whether the gaze is aimed.
 * Operands are the crouch, the left and right arms, then the gaze.
 */
export const compileCourtBoxOut: readonly ReturnType<typeof AutoMovieMotionCompiler.human<BoxOutPhase>>[] =
  [false, true].map((watching: boolean) =>
    prepareBuiltinMotion<BoxOutPhase>(() =>
      AutoMovieMotionCompiler.human<BoxOutPhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "enteredStanding", props: {} },
        stages: [
          { operation: "trunkCrouch", index: 0, extend: [0, 1] },
          ...(watching ? [{ operation: "lookAt", index: 3 } satisfies IAutoMovieMotionHumanStage] : []),
        ],
        parts: [
          { type: "slot", slot: 1 },
          { type: "input", operation: "reachArm", index: 1 },
          { type: "input", operation: "reachArm", index: 2 },
          // The gaze leads the seal, but its events stay out of the act.
          ...(watching ? [{ type: "slot", slot: 2, events: "omit" } satisfies IAutoMovieMotionHumanPart<BoxOutInstant>] : []),
        ],
        policy: {
          decisive: "ready",
          family: "boxOut",
        },
      }),
    ),
  );
