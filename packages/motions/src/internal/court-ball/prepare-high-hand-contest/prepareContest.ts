import type {
  IAutoMovieMotionHumanPart,
  IAutoMovieMotionHumanStage,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { ContestInstant } from "./ContestInstant";
import type { ContestPhase } from "./ContestPhase";

/**
 * Crouch over the entered posture, aim the optional gaze from the crouch,
 * then raise both palms from the crouch. Index by whether the gaze is aimed.
 * Operands are the crouch, the left and right arms, then the gaze.
 */
export const prepareContest: readonly ReturnType<typeof AutoMovieMotionCompiler.human<ContestPhase>>[] =
  [false, true].map((watching: boolean) =>
    prepareBuiltinMotion<ContestPhase>(() =>
      AutoMovieMotionCompiler.human<ContestPhase>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        stages: [
          { operation: "trunkCrouch", index: 0, extend: [0, 1] },
          ...(watching ? [{ operation: "lookAt", index: 3 } satisfies IAutoMovieMotionHumanStage] : []),
        ],
        // Each prerequisite reports its warnings where it is published.
        stageWarnings: "publication",
        parts: [
          { type: "slot", slot: 1 },
          { type: "input", operation: "reachArm", index: 1 },
          { type: "input", operation: "reachArm", index: 2 },
          // The gaze leads the contest, but its events stay out of the act.
          ...(watching ? [{ type: "slot", slot: 2, events: "omit" } satisfies IAutoMovieMotionHumanPart<ContestInstant>] : []),
        ],
        policy: { decisive: "stroke" },
      }),
    ),
  );
