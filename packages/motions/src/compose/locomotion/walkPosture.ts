import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieMotionHumanWalkFoot,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareWalkSwingSeams } from "./prepareWalkSwingSeams";
import { standAbduction } from "./stand";
import { prepareHumanTrunkPosePivot } from "../internal/humanTrunkPosePivot";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";
import { prepareHumanTrunkPoseIncline } from "../internal/humanTrunkPoseIncline";
import type { IWalkLocomoteSwingsSwing } from "./walkLocomoteSwings";
import { WALK_REACH_SIDES } from "./walkReach";
import type { IWalkReachGround } from "./walkReach";
import type { IWalkFootEnd } from "./walkFoot";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import type { IAutoMovieMotionHumanTrunk } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Prepare one stepping take's standing alignment and assemble its posture
 * before arm carriage, writing only requested leg goals.
 * Parameter body: The take's fixed body.
 * Parameter gait: Its trunk lean and arm geometry.
 * Parameter arms: The authored and manner-scaled arm swing multiplier.
 * Parameter elbows: The authored added shoulder abduction, degrees.
 * Parameter steps: The take's fixed step clock and phase readers.
 * Parameter solve: The take's same-second pelvis/foot solve, sharing the phase and
 * amount this reader already evaluated at that exact second.
 * Parameter swings: The scheduled transitions between stance and flight.
 * Returns: A clamped action-second reader; omitted leg/channel demand writes
 * the complete posture.
 */
// MIDDLE
/*
 * The record a stepping take's solve hands the posture, and the chest's
 * counter-rotation.
 */

/*
 * The settled feet and pelvis the gait's posture reads at one second.
 */
export interface IWalkPostureSettled {
  /*
   * Each foot as its schedule has it.
   */
  feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>;

  /*
   * The pelvis joint's clinical angles, degrees.
   */
  hips: readonly [number, number, number];

  /*
   * The pelvis lowered onto its stances.
   */
  settled: IWalkReachGround;

  /*
   * Each foot as reached from the settled pelvis.
   */
  reached: Record<AutoMovieHumanSide, IWalkFootEnd>;
}

/*
 * The pelvis's turn and tilt with the stride, degrees either way (Perry and
 * Burnfield, normal gait kinematics: about 4° each).
 */
export const WALK_POSTURE_PELVIS: number = 4;
