import {
  AutoMovieBodyRegion,
  AutoMovieHumanoidBone,
  IAutoMovieMotion,
  type IAutoMovieExpression,
  type IAutoMovieJointPose,
  type IAutoMovieKeyframe,
  type IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import type { IAutoMovieMaskedChannels } from "./IAutoMovieMaskedChannels";
import type { IMaskedKeyframe } from "./IMaskedKeyframe";

export function maskMotionToRegion(
  motion: IAutoMovieMotion,
  region: AutoMovieBodyRegion,
  keepRoot: boolean,
  ownsKeyframes: boolean,
): IAutoMovieMaskedChannels & { motion: IAutoMovieMotion } {
  const bones: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    AutoMovieEngineKinematics.bodyRegionBones(region),
  );
  // Expression is FACE content: joints are made disjoint by the bone filter
  // below, but a synthesizer authoring an expression on a non-face clip (a
  // grimace on a fullBody stagger) used to ride through and overlap an emote
  // ungated. Layering resolves expressions last-envelope-wins, so one
  // silently ate the other (#1101). Stripping it here makes the fullBody↔face
  // exemption's disjointness claim true by construction: only the face
  // region's owner speaks for the face.
  const keepExpression: boolean = region === "face";
  const dropped: Set<AutoMovieHumanoidBone> = new Set();
  let droppedRoot: boolean = false;
  let droppedExpression: boolean = false;
  function filterJoints(pose: IAutoMoviePose): IAutoMovieJointPose[] {
    return pose.joints.filter((joint: IAutoMovieJointPose): boolean => {
      const bone: AutoMovieHumanoidBone = joint.bone;
      if (bones.has(bone)) return true;
      dropped.add(bone);
      return false;
    });
  }
  // Sequencing borrows poses across cycles. Filter each borrowed pose once,
  // keeping a separate joint array on every output key.
  const cycleJoints: Map<IAutoMoviePose, IAutoMovieJointPose[]> | undefined =
    ownsKeyframes ? new Map() : undefined;
  function maskKeyframe(keyframe: IAutoMovieKeyframe): IMaskedKeyframe {
    const source: IAutoMoviePose = keyframe.pose;
    if (!keepRoot && source.root !== null) droppedRoot = true;
    if (!keepExpression && keyframe.expression !== null) droppedExpression = true;
    let joints: IAutoMovieJointPose[] | undefined = cycleJoints?.get(source);
    if (joints === undefined) {
      joints = filterJoints(source);
      cycleJoints?.set(source, joints);
    }
    const pose: IAutoMoviePose = {
      ...source,
      root: keepRoot ? source.root : null,
      joints: cycleJoints === undefined ? joints : [...joints],
    };
    const expression: IAutoMovieExpression | null = keepExpression
      ? keyframe.expression
      : null;
    if (!ownsKeyframes) return { ...keyframe, pose, expression };
    keyframe.pose = pose;
    keyframe.expression = expression;
    return keyframe;
  }
  const masked: IAutoMovieMotion = ownsKeyframes
    ? motion
    : { ...motion, keyframes: motion.keyframes.map(maskKeyframe) };
  if (ownsKeyframes) motion.keyframes.forEach(maskKeyframe);
  return {
    motion: masked,
    // Sorted so the reported list is stable whatever order the keyframes
    // happened to name the bones in (the engine is deterministic, and its
    // diagnostics are part of that).
    bones: [...dropped].sort(AutoMovieEngineText.compareCodeUnits),
    root: droppedRoot,
    expression: droppedExpression,
  };
}
