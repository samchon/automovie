import type {
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanStage,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { BASKETBALL_READY_INTERRUPTS } from "./BASKETBALL_READY_INTERRUPTS";
import type { ReadyInstant } from "./ReadyInstant";
import type { ReadyPhase } from "./ReadyPhase";

/**
 * Crouch over the entered feet, aim the optional gaze from the crouch, then
 * raise both hands from the crouch. Index by whether the gaze is watched.
 * Operands are the crouch, the left and right arms, then the gaze.
 */
export const compileCourtReady: readonly ReturnType<typeof AutoMovieMotionCompiler.human<ReadyPhase>>[] =
  [false, true].map((watching: boolean) =>
    prepareBuiltinMotion<ReadyPhase>(() =>
      AutoMovieMotionCompiler.human<ReadyPhase>({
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
          // The gaze leads the stance, but its events stay out of the act.
          ...(watching ? [{ type: "slot", slot: 2, events: "omit" } satisfies IAutoMovieMotionHumanPart<ReadyInstant>] : []),
        ],
        policy: {
          decisive: "ready",
          family: "ready",
          // A free head lets an overlaid look take the gaze.
          ...(watching ? {} : { yields: ["head"] as const }),
          interrupts: BASKETBALL_READY_INTERRUPTS,
        },
      }),
    ),
  );
