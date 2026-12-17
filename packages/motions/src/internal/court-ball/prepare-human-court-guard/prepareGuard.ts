import type { IAutoMovieMotionHumanPart } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { GuardInstant } from "./GuardInstant";
import type { GuardPhase } from "./GuardPhase";

/**
 * Over the prepared footwork, crouch in place when the guard does not travel,
 * then watch the opponent over the footwork and any crouch, then raise the
 * optional contest hand over all of them. A crouch or gaze refusal publishes
 * only its prefix. A refused footwork with a playable prefix publishes just
 * that prefix without the planned events. Index by crouch, then contest:
 * operands are the optional crouch, the gaze, then the optional arm.
 */
export const prepareGuard: readonly ReturnType<typeof AutoMovieMotionCompiler.human<GuardPhase>>[] =
  [false, true].flatMap((crouching: boolean) =>
    [false, true].map((contesting: boolean) => {
      const c: number = crouching ? 1 : 0;
      const under: number[] = crouching ? [0, 1] : [0];
      return prepareBuiltinMotion<GuardPhase>(() =>
        AutoMovieMotionCompiler.human<GuardPhase>({
          type: "human",
          timing: { type: "prepared", index: 0 },
          base: { type: "prepared", index: 0 },
          onBaseFailure: { events: "none" },
          parts: [
            ...(crouching
              ? [{ type: "input", operation: "trunkCrouch", index: 0, stopOnRefusal: true } satisfies IAutoMovieMotionHumanPart<GuardInstant>]
              : []),
            { type: "input", operation: "lookAt", index: c, stopOnRefusal: true, over: under },
            ...(contesting
              ? [{ type: "input", operation: "reachArm", index: c + 1, over: [...under, c + 1] } satisfies IAutoMovieMotionHumanPart<GuardInstant>]
              : []),
          ],
          policy: { family: "walk" },
        }),
      );
    }),
  );
