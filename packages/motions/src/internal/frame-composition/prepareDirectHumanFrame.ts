import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareProjectedHumanFrameInclude as include } from "./prepareProjectedHumanFrameInclude";

/**
 * Bind a direct world-space motion's exact track and joint dependencies for
 * any explicit bone demand, including full-skeleton demands, bypassing segment
 * composition and intermediate posture-dictionary materialization when no
 * overlays, holds, layers, sources, or posture tracks apply.
 *
 * Follows ozz-animation's separation of prepared track sampling from composed
 * blending (`guillaumeblanc/ozz-animation@744eb9d`, MIT,
 * `src/animation/runtime/sampling_job.cc`).
 */
export function prepareDirectHumanFrame(
  body: IAutoMovieMotionHumanBody,
  motion: IAutoMovieMotionHumanPrepared,
  requested: readonly AutoMovieHumanoidBone[],
): ((t: number) => IAutoMoviePose) | undefined {
  const { id, bones }: IAutoMovieMotionHumanBody["skeleton"] = body.skeleton;
  const reachable: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    body.topology.reachableBones,
  );
  const output: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
  for (let i: number = 0; i < requested.length; ++i) {
    const bone: AutoMovieHumanoidBone = requested[i]!;
    if (reachable.has(bone)) include(body, output, bone);
  }
  const reads: Set<AutoMovieHumanoidBone> = new Set(output);
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  for (let i: number = motion.tracks.length - 1; i >= 0; --i) {
    const track: IAutoMovieMotionHumanPreparedTrack = motion.tracks[i]!;
    if (track.type === "prop") continue;
    if (track.source !== undefined) return undefined;
    if (track.type === "root") tracks.push(track);
    else if (track.type === "joint") {
      if (reads.has(track.bone)) tracks.push(track);
    } else if (track.type === "limb") {
      const constants: IAutoMoviePrepareChainConstants.IConstants | undefined =
        body.chains[track.limb];
      if (
        constants === undefined ||
        track.on !== undefined ||
        track.input !== undefined ||
        track.inputFollow !== undefined
      )
        return undefined;
      const { upper, lower, effector }: IAutoMoviePlantChain = constants.chain;
      if (!reads.has(upper) && !reads.has(lower) && !reads.has(effector))
        continue;
      include(body, reads, effector);
      tracks.push(track);
    } else return undefined;
  }
  const sample: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareSample> =
    AutoMovieMotionHumanEvaluator.prepareSample(
      body,
      { ...motion, tracks: tracks.reverse() },
      true,
    );
  const settled: ReadonlySet<AutoMovieHumanoidBone> = new Set(body.settled);
  const projectValues: IAutoMovieClampPose.IJoints["values"] =
    body.projection.joints.values;
  const standardProjection: boolean =
    body.projection.joints.values === body.projection.values;
  const rowBones: AutoMovieHumanoidBone[] = [];
  const rowSettledList: number[] = [];
  for (let i: number = 0; i < bones.length; ++i) {
    const bone: AutoMovieHumanoidBone = bones[i]!.bone;
    if (output.has(bone)) {
      rowBones.push(bone);
      rowSettledList.push(settled.has(bone) ? 1 : 0);
    }
  }
  const rowCount: number = rowBones.length;
  const rowSettled: Uint8Array = Uint8Array.from(rowSettledList);
  const zeroF: Float64Array = new Float64Array(rowCount);
  const zeroA: Float64Array = new Float64Array(rowCount);
  const zeroT: Float64Array = new Float64Array(rowCount);
  if (standardProjection) {
    for (let i: number = 0; i < rowCount; ++i) {
      if (rowSettled[i] === 1) continue;
      const clamped: IAutoMovieJointPose = projectValues(
        rowBones[i]!,
        0,
        0,
        0,
      );
      zeroF[i] = clamped.flexion ?? 0;
      zeroA[i] = clamped.abduction ?? 0;
      zeroT[i] = clamped.twist ?? 0;
    }
  }
  const halfDegToRad: number = AutoMovieEngineQuaternion.DEG2RAD * 0.5;
  return (t: number): IAutoMoviePose => {
    const posture: IAutoMovieMotionHumanPosture = sample(t, []).posture;
    let rotation: IAutoMovieQuaternion;
    if (posture.pitch === 0 && posture.roll === 0) {
      if (posture.yaw === 0) {
        rotation = { x: 0, y: 0, z: 0, w: 1 };
      } else {
        const half: number = posture.yaw * halfDegToRad;
        rotation = { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) };
      }
    } else {
      rotation = humanPostureHeading(posture);
    }
    const sourceJoints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
    const joints: IAutoMovieJointPose[] =
      new Array<IAutoMovieJointPose>(rowCount);
    for (let i: number = 0; i < rowCount; ++i) {
      const bone: AutoMovieHumanoidBone = rowBones[i]!;
      const angles: readonly [number, number, number] | undefined =
        sourceJoints[bone];
      if (angles === undefined) {
        if (rowSettled[i] === 1) {
          joints[i] = { bone, flexion: 0, abduction: 0, twist: 0 };
        } else if (standardProjection) {
          joints[i] = {
            bone,
            flexion: zeroF[i]!,
            abduction: zeroA[i]!,
            twist: zeroT[i]!,
          };
        } else {
          const clamped: IAutoMovieJointPose = projectValues(bone, 0, 0, 0);
          joints[i] = {
            bone,
            flexion: clamped.flexion ?? 0,
            abduction: clamped.abduction ?? 0,
            twist: clamped.twist ?? 0,
          };
        }
        continue;
      }
      const flexion: number = angles[0];
      const abduction: number = angles[1];
      const twist: number = angles[2];
      if (rowSettled[i] === 1) {
        joints[i] = { bone, flexion, abduction, twist };
      } else {
        const clamped: IAutoMovieJointPose = projectValues(
          bone,
          flexion,
          abduction,
          twist,
        );
        joints[i] = {
          bone,
          flexion: clamped.flexion ?? 0,
          abduction: clamped.abduction ?? 0,
          twist: clamped.twist ?? 0,
        };
      }
    }
    return {
      skeleton: id,
      root: AutoMovieEngineTransform.of(posture.root, rotation),
      joints,
    };
  };
}
