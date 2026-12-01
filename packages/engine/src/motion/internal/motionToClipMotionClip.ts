import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  IAutoMovieMotion,
  IAutoMovieMotionClipBridge,
  IAutoMovieMotionKeyTolerance,
  IAutoMovieMotionToClip,
  IAutoMovieNode,
} from "@automovie/interface";

import {
  jointToQuaternionKinematics,
} from "../../kinematics/internal/jointToQuaternionKinematics";
import {
  skeletonJointAxesKinematics,
} from "../../kinematics/internal/skeletonJointAxesKinematics";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionRootNodeId } from "../../resolve/AutoMovieEngineMotionRootNodeId";
import { lerpChannelValues } from "../../resolve/internal/lerpChannelValues";
import { slerpChannelValues } from "../../resolve/internal/slerpChannelValues";
import { AutoMovieEngineMotionSampling } from "../AutoMovieEngineMotionSampling";
import { selectMotionKnots } from "./selectMotionKnots";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";

/*
 * Bake admitted clinical motion into general node tracks at a positive sample
 * rate, default24Hz, with matching rig clinical tables. Full local bone
 * rotations and rigid root translation/rotation reproduce FK at bake times;
 * bone/root scale is ignored as in resolvePose, expressions are omitted, and
 * inter-sample quaternion interpolation approximates clinical easing rather
 * than preserving it exactly. A tolerance adds the motion's keyframe times to
 * the bake grid and keeps per track only the samples its bound needs
 * (`selectMotionKnots`).
 */
export function motionToClipMotionClip(
  props: IAutoMovieMotionToClip.IProps,
): IAutoMovieMotionClipBridge {
  const { motion, skeleton }: IAutoMovieMotionToClip.IProps = props;
  const prefix: string = props.nodePrefix ?? "";
  const sampleRate: number = props.sampleRate ?? DEFAULT_SAMPLE_RATE;
  if (sampleRate <= 0)
    throw new Error(
      `motionToClip sampleRate must be > 0, but was ${sampleRate}`,
    );
  if (motion.duration <= 0)
    throw new Error(
      `motionToClip motion "${motion.id}" duration must be > 0, but was ${motion.duration}`,
    );
  if (motion.keyframes.length === 0)
    throw new Error(
      `motionToClip motion "${motion.id}" must have keyframes to bake`,
    );

  const boneNames: Set<AutoMovieHumanoidBone> = new Set(
    skeleton.bones.map(
      (bone: IAutoMovieBone): AutoMovieHumanoidBone => bone.bone,
    ),
  );
  const articulated: Set<AutoMovieHumanoidBone> = new Set();
  let hasRoot: boolean = false;
  for (const frame of motion.keyframes) {
    for (const joint of frame.pose.joints) {
      if (!boneNames.has(joint.bone))
        throw new Error(
          `motionToClip motion "${motion.id}" articulates bone "${joint.bone}" that skeleton "${skeleton.id}" does not have`,
        );
      articulated.add(joint.bone);
    }
    if (frame.pose.root !== null) hasRoot = true;
  }

  const nodes: IAutoMovieNode[] = AutoMovieEngineResolve.lowerSkeletonNodes({
    skeleton,
    prefix,
  });
  const jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxesKinematics(skeleton, props.jointAxes);
  const tolerance: IAutoMovieMotionKeyTolerance | undefined = props.tolerance;
  const grid: IGrid =
    tolerance === undefined
      ? { times: AutoMovieEngineMotionSampling.sampleTimes(motion.duration, sampleRate), branches: [] }
      : referenceGrid(motion, sampleRate);
  const times: number[] = grid.times;
  const samples: IAutoMoviePose[] = times.map(
    (time: number): IAutoMoviePose =>
      AutoMovieEngineMotionSampling.samplePose(motion, time),
  );
  const jointsBySample: Map<AutoMovieHumanoidBone, IAutoMovieJointPose>[] =
    samples.map(
      (
        pose: IAutoMoviePose,
      ): Map<AutoMovieHumanoidBone, IAutoMovieJointPose> => {
        const joints: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> =
          new Map();
        for (const joint of pose.joints)
          if (!joints.has(joint.bone)) joints.set(joint.bone, joint);
        return joints;
      },
    );

  const tracks: IAutoMovieTrack[] = [];
  if (hasRoot) {
    tracks.push(
      rootTrack(times, samples, "translation", prefix),
      rootTrack(times, samples, "rotation", prefix),
    );
  }
  // Deterministic track order: skeleton declaration order, articulated only.
  // An unarticulated bone keeps its node rest transform, which already equals
  // resolvePose's identity-articulation local rotation.
  for (const bone of skeleton.bones) {
    if (!articulated.has(bone.bone)) continue;
    const values: number[] = [];
    for (const joints of jointsBySample) {
      const joint: IAutoMovieJointPose | undefined = joints.get(bone.bone);
      const articulation: IAutoMovieQuaternion =
        joint === undefined
          ? AutoMovieEngineQuaternion.identity()
          : jointToQuaternionKinematics(
              joint,
              jointAxes[bone.bone],
              props.restFrames?.[bone.bone],
            );
      const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        bone.rest.rotation,
        articulation,
      );
      values.push(local.x, local.y, local.z, local.w);
    }
    tracks.push({
      channel: {
        kind: "node",
        node: `${prefix}${bone.bone}`,
        path: "rotation",
      },
      times: [...times],
      values,
      interpolation: "linear",
    });
  }

  return {
    clip: {
      id: motion.id,
      name: null,
      duration: motion.duration,
      loop: motion.loop,
      tracks:
        tolerance === undefined
          ? tracks
          : tracks.map(
              (track: IAutoMovieTrack): IAutoMovieTrack =>
                reduceTrack(track, grid.branches, tolerance),
            ),
    },
    nodes,
  };
}

const DEFAULT_SAMPLE_RATE: number = 24;

/*
 * The bake grid and the indices of its branch samples.
 */
interface IGrid {
  /*
   * Ascending clip seconds.
   */
  times: number[];

  /*
   * Indices of the motion's keyframe times on the grid, ascending.
   */
  branches: number[];
}

/*
 * The bake grid with the motion's keyframe times inside the clip merged in.
 * A keyframe is where the clinical path changes easing, the branch time the
 * reduction must keep; the uniform grid alone would cut its corner.
 */
function referenceGrid(motion: IAutoMovieMotion, sampleRate: number): IGrid {
  const branchTimes: Set<number> = new Set();
  for (const frame of motion.keyframes)
    if (frame.time > 0 && frame.time < motion.duration)
      branchTimes.add(frame.time);
  const times: number[] = [
    ...new Set([...AutoMovieEngineMotionSampling.sampleTimes(motion.duration, sampleRate), ...branchTimes]),
  ].sort((left: number, right: number): number => left - right);
  const branches: number[] = [];
  times.forEach((time: number, index: number): void => {
    if (branchTimes.has(time)) branches.push(index);
  });
  return { times, branches };
}

/*
 * Keep only the samples one baked track needs to stay within its channel's
 * bound at every grid sample. A rotation is measured by geodesic angle against
 * the slerp playback uses, a translation by distance against linear
 * interpolation; both are the sampler's own interpolants, so the bound is what
 * playback shows at the grid times.
 */
function reduceTrack(
  track: IAutoMovieTrack,
  branches: readonly number[],
  tolerance: IAutoMovieMotionKeyTolerance,
): IAutoMovieTrack {
  const { times, values }: IAutoMovieTrack = track;
  const rotation: boolean = AutoMovieEngineResolve.channelIsRotation(track.channel);
  const width: number = rotation ? 4 : 3;
  function at(index: number): number[] {
    return values.slice(width * index, width * index + width);
  }
  const knots: number[] = selectMotionKnots(
    times.length,
    branches,
    (from: number, to: number): selectMotionKnots.ISegment => {
      const left: number[] = at(from);
      const right: number[] = at(to);
      const start: number = times[from]!;
      const span: number = times[to]! - start;
      return (sample: number): number => {
        const u: number = (times[sample]! - start) / span;
        const source: number[] = at(sample);
        return rotation
          ? geodesicDegrees(slerpChannelValues(left, right, u), source) /
              tolerance.rotation
          : distance(lerpChannelValues(left, right, u), source) /
              tolerance.translation;
      };
    },
  );
  return {
    ...track,
    times: knots.map((index: number): number => times[index]!),
    values: knots.flatMap((index: number): number[] => at(index)),
  };
}

/*
 * The shortest angle between two XYZW rotations, degrees.
 */
function geodesicDegrees(a: readonly number[], b: readonly number[]): number {
  return (
    (AutoMovieEngineQuaternion.angle(
      { x: a[0]!, y: a[1]!, z: a[2]!, w: a[3]! },
      { x: b[0]!, y: b[1]!, z: b[2]!, w: b[3]! },
    ) *
      180) /
    Math.PI
  );
}

/*
 * The distance between two XYZ points, metres.
 */
function distance(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
}

/*
 * The root node's translation or rotation track from the sampled root.
 */
function rootTrack(
  times: number[],
  samples: IAutoMoviePose[],
  path: "translation" | "rotation",
  prefix: string,
): IAutoMovieTrack {
  const values: number[] = [];
  for (const pose of samples) {
    if (path === "translation") {
      const t: IAutoMovieVector3 = pose.root?.translation ?? {
        x: 0,
        y: 0,
        z: 0,
      };
      values.push(t.x, t.y, t.z);
    } else {
      const r: IAutoMovieQuaternion =
        pose.root?.rotation ?? AutoMovieEngineQuaternion.identity();
      values.push(r.x, r.y, r.z, r.w);
    }
  }
  return {
    channel: {
      kind: "node",
      node: `${prefix}${AutoMovieEngineMotionRootNodeId}`,
      path,
    },
    times: [...times],
    values,
    interpolation: "linear",
  };
}
