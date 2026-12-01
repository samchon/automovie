import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import { HumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { JumpGroundPostureData } from "./JumpGroundPostureData";
import { rangeSteppingFoot } from "../locomotion/rangeSteppingFoot";
import { fitHumanPosture } from "../../posture/internal/fitHumanPosture";
import { assembleHumanPosture } from "../../posture/internal/assembleHumanPosture";
import type { HumanArmSwingAngles } from "../../posture/internal/HumanArmSwingAngles";
import { swingHumanArmTrajectory } from "../../posture/internal/HumanArmSwing";

/*
 * Fit the reaching foot during push-off and clear the arms against the bent
 * legs.
 * Parameter body: The jumping body's limb lengths and collision geometry.
 * Parameter posture: The ground phase's actual lowered posture and world goals.
 * Parameter phase: The reaching side during push-off, or the two-foot landing.
 * Parameter read: The operation's FK reader, shared with lowering and fitting.
 * Parameter solved: The stepping foot's prepared pitch (`rangeSteppingFoot.pitch`).
 * Returns: Corrected ground-phase demands for both endpoint construction and
 * playback.
 */
export function jumpGroundPosture(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  phase: "left" | "right" | "landing",
  read: IAutoMoviePoseResolution.Getter,
  solved?: number,
  hinted?: HumanArmSwingAngles,
): IAutoMovieMotionHumanPosture {
  const lowered: IAutoMovieMotionHumanPosture =
    phase === "landing"
      ? posture
      : rangeSteppingFoot(body, posture, phase, read, undefined, solved);
  return HumanArmSwing(
    body,
    lowered,
    JumpGroundPostureData.ARMS,
    read,
    undefined,
    undefined,
    undefined,
    hinted,
  );
}
/*
 * Native observation of the ground writer and its same-instant leg fit.
 */

/*
 * Prepare the arm clearance hints over a fixed push or landing phase.
 */
export function jumpGroundPostureTrajectory(
  body: IAutoMovieMotionHumanBody,
  from: number,
  to: number,
  phase: "left" | "right" | "landing",
  posture: (seconds: number) => IAutoMovieMotionHumanPosture,
  pitch?: (seconds: number) => number,
): ReturnType<typeof swingHumanArmTrajectory> {
  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  return swingHumanArmTrajectory(
    body,
    from,
    to,
    (seconds: number): IAutoMovieMotionHumanPosture => {
      const raw: IAutoMovieMotionHumanPosture = posture(seconds);
      return phase === "landing"
        ? raw
        : rangeSteppingFoot(
            body,
            raw,
            phase,
            read,
            undefined,
            pitch?.(seconds),
          );
    },
    JumpGroundPostureData.ARMS,
  );
}

/*
 * The ground writer's sample: the legs lowered onto the stepping foot's
 * range, fitted, and both arms cleared of those fitted legs.
 * Parameter body: The body.
 * Parameter posture: The ground posture.
 * Parameter phase: The stepping foot, or the landing.
 * Parameter read: The forward-kinematics reader.
 * Parameter projection: The range-of-motion projector, if borrowed.
 * Parameter solved: The stepping foot's solved range, if any.
 * Returns: The sample.
 */
export function jumpGroundPostureSample(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  phase: "left" | "right" | "landing",
  read: IAutoMoviePoseResolution.Getter,
  projection?: IAutoMovieMotionHumanPosture.Projection,
  solved?: number,
  hinted?: HumanArmSwingAngles,
): IAutoMovieMotionHumanPlayback.ISample {
  const lowered: IAutoMovieMotionHumanPosture =
    phase === "landing"
      ? posture
      : rangeSteppingFoot(body, posture, phase, read, undefined, solved);
  const assembled: IAutoMovieMotionHumanPosture.IAssembled =
    assembleHumanPosture(body, lowered);
  const seeded: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
    fitHumanPosture(body, assembled, {}, read);
  const cleared: IAutoMovieMotionHumanPosture = HumanArmSwing(
    body,
    lowered,
    JumpGroundPostureData.ARMS,
    read,
    projection,
    seeded.pose,
    undefined,
    hinted,
  );
  return { posture: cleared };
}
