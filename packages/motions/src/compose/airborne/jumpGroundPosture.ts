import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { prepareRangeSteppingFoot } from "../locomotion/rangeSteppingFoot";
import type { HumanArmSwingAngles } from "../../posture/internal/HumanArmSwingAngles";
import { prepareSwingHumanArmTrajectory } from "../../posture/internal/HumanArmSwing";
import { JUMP_ARMS } from "./JUMP_ARMS";

/*
 * Fit the reaching foot during push-off and clear the arms against the bent
 * legs.
 * Parameter body: The jumping body's limb lengths and collision geometry.
 * Parameter phase: The reaching side during push-off, or the two-foot landing.
 * Returns: The reader of the corrected ground-phase demands for both endpoint
 * construction and playback, at the ground phase's actual lowered posture and
 * world goals, the stepping foot's prepared pitch (`rangeSteppingFoot.pitch`)
 * and the arms' hints.
 */
export function prepareJumpGroundPosture(
  body: IAutoMovieMotionHumanBody,
  phase: "left" | "right" | "landing",
): (
  posture: IAutoMovieMotionHumanPosture,
  solved?: number,
  hinted?: HumanArmSwingAngles,
) => IAutoMovieMotionHumanPosture {
  const ranged: ReturnType<typeof prepareRanged> = prepareRanged(body, phase);
  const swing: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
    body,
    JUMP_ARMS,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    solved?: number,
    hinted?: HumanArmSwingAngles,
  ): IAutoMovieMotionHumanPosture =>
    swing(ranged(posture, solved), undefined, hinted);
}

/*
 * Prepare the arm clearance hints over a fixed push or landing phase.
 */
export function prepareJumpGroundPostureTrajectory(
  body: IAutoMovieMotionHumanBody,
  start: number,
  end: number,
  phase: "left" | "right" | "landing",
  posture: (t: number) => IAutoMovieMotionHumanPosture,
  pitch?: (t: number) => number,
): (t: number) => HumanArmSwingAngles {
  const ranged: ReturnType<typeof prepareRanged> = prepareRanged(body, phase);
  return prepareSwingHumanArmTrajectory(
    body,
    start,
    end,
    pitch === undefined
      ? (t: number): IAutoMovieMotionHumanPosture => ranged(posture(t))
      : (t: number): IAutoMovieMotionHumanPosture =>
          ranged(posture(t), pitch(t)),
    JUMP_ARMS,
  );
}

/*
 * A ground posture with its reaching foot in range; a landing has none.
 */
function prepareRanged(
  body: IAutoMovieMotionHumanBody,
  phase: "left" | "right" | "landing",
): (
  posture: IAutoMovieMotionHumanPosture,
  solved?: number,
) => IAutoMovieMotionHumanPosture {
  if (phase === "landing")
    return (posture: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture =>
      posture;
  const range: ReturnType<typeof prepareRangeSteppingFoot> =
    prepareRangeSteppingFoot(body, phase);
  return (
    posture: IAutoMovieMotionHumanPosture,
    solved?: number,
  ): IAutoMovieMotionHumanPosture => range(posture, undefined, solved);
}
