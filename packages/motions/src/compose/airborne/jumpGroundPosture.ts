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

