import {
  AutoMovieBodyRegion,
  AutoMovieHumanoidBone,
  IAutoMovieMotion,
  IAutoMovieTransform,
} from "@automovie/interface";
import type {
  AutoMovieEasing,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
} from "@automovie/interface";
import { bodyRegionBones } from "../../perform/internal/bodyRegionBones";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import type { IAutoMovieMaskedChannels } from "./IAutoMovieMaskedChannels";
import type { IMaskMotionToRegionKeyframe } from "./IMaskMotionToRegionKeyframe";

export function maskMotionToRegion(
  motion: IAutoMovieMotion,
  region: AutoMovieBodyRegion,
  keepRoot: boolean,
): IAutoMovieMaskedChannels & { motion: IAutoMovieMotion } {
  const bones: Set<AutoMovieHumanoidBone> = new Set(bodyRegionBones(region));
  // Expression is FACE content: joints are made disjoint by the bone filter
  // below, but a synthesizer authoring an expression on a non-face clip (a
  // grimace on a fullBody stagger) used to ride through and overlap an emote
  // ungated. Layering resolves expressions last-envelope-wins, so one
  // silently ate the other (#1101). Stripping it here makes the fullBody↔face
  // exemption's disjointness claim true by construction: only the face
  // region's owner speaks for the face.
  const keepExpression: boolean = region === "face";
  const dropped: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  let droppedRoot: boolean = false;
  let droppedExpression: boolean = false;
  const keyframes: IMaskMotionToRegionKeyframe[] = motion.keyframes.map(
    (
      keyframe: IAutoMovieKeyframe,
    ): {
      expression: IAutoMovieExpression | null;
      pose: {
        root: IAutoMovieTransform | null;
        joints: IAutoMovieJointPose[];
        skeleton: string;
      };
      time: number;
      easing: AutoMovieEasing;
      bezier: [number, number, number, number] | null;
    } => {
      if (!keepRoot && keyframe.pose.root !== null) droppedRoot = true;
      if (!keepExpression && keyframe.expression !== null)
        droppedExpression = true;
      return {
        ...keyframe,
        expression: keepExpression ? keyframe.expression : null,
        pose: {
          ...keyframe.pose,
          root: keepRoot ? keyframe.pose.root : null,
          joints: keyframe.pose.joints.filter(
            (joint: IAutoMovieJointPose): boolean => {
              if (bones.has(joint.bone)) return true;
              dropped.add(joint.bone);
              return false;
            },
          ),
        },
      };
    },
  );
  return {
    motion: { ...motion, keyframes },
    // Sorted so the reported list is stable whatever order the keyframes
    // happened to name the bones in (the engine is deterministic, and its
    // diagnostics are part of that).
    bones: [...dropped].sort(AutoMovieEngineText.compareCodeUnits),
    root: droppedRoot,
    expression: droppedExpression,
  };
}
