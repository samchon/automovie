import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { PassPhase } from "./PassPhase";

/**
 * Crouch over the entered posture and aim the gaze from the crouch. Both arms
 * then push from the crouch, the first refusal ending the pass. Both fingers
 * shape over the original context, and only when both succeed is the gaze
 * published and the ball launched from the arms. Operands are the crouch, the
 * gaze, the left and right arms, the left and right fingers, then the launch.
 */
export const preparePass: ReturnType<typeof AutoMovieMotionCompiler.human<PassPhase>> =
  prepareBuiltinMotion<PassPhase>(() =>
    AutoMovieMotionCompiler.human<PassPhase>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      stages: [
        { operation: "trunkCrouch", index: 0, extend: [0, 1] },
        { operation: "lookAt", index: 1 },
      ],
      parts: [
        { type: "slot", slot: 1 },
        { type: "input", operation: "reachArm", index: 2, stopOnRefusal: true },
        { type: "input", operation: "reachArm", index: 3, stopOnRefusal: true },
        { type: "input", operation: "handShape", index: 4, context: 0 },
        { type: "input", operation: "handShape", index: 5, context: 0 },
        { type: "slot", slot: 2, requires: [6, 7] },
        {
          type: "input",
          operation: "custodyLaunch",
          index: 6,
          requires: [6, 7],
          over: [4, 5],
        },
      ],
      policy: { decisive: "stroke" },
    }),
  );
