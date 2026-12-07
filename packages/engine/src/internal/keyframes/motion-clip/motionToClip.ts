import {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieVector3,
  type IAutoMovieMotionClipBridge,
  type IAutoMovieMotionKeyTolerance,
  type IAutoMovieMotionToClip,
  type IAutoMovieNode,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { skeletonJointAxes } from "../../kinematics/joint-axes/skeletonJointAxes";
import { prepareJointToQuaternion } from "../../pose-resolution/prepareJointToQuaternion";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import {
  AutoMovieEngineMotionRootNodeId,
} from "../../../resolve/AutoMovieEngineMotionRootNodeId";
import { AutoMovieEngineResolve } from "../../../resolve/AutoMovieEngineResolve";
import { prepareLerpChannelValues } from "../../animation-channels/lerpChannelValues";
import { prepareSlerpChannelValues } from "../../animation-channels/prepareSlerpChannelValues";
import { prepareSamplePose } from "../motion-sampling/prepareSamplePose";
import { prepareWindowSampleTimes } from "../motion-sampling/prepareWindowSampleTimes";
import { type MotionKnotSegment, selectMotionKnots } from "../selectMotionKnots";
import { ascending } from "./ascending";

const DEFAULT_SAMPLE_RATE: number = 24;

/**
 * The bake grid and the indices of its branch samples.
 */
interface IReferenceGrid {
  /**
   * Ascending clip seconds.
   */
  times: number[];

  /**
   * Indices of the motion's keyframe times on the grid, ascending.
   */
  branches: number[];
}

/**
 * The bake grid with the motion's keyframe times inside the clip merged in.
 * A keyframe is where the clinical path changes easing, the branch time the
 * reduction must keep; the uniform grid alone would cut its corner.
 */
function referenceGrid(
  motion: IAutoMovieMotion,
  sampleRate: number,
): IReferenceGrid {
  const branchTimes: number[] = motion.keyframes
    .map((frame: IAutoMovieKeyframe): number => frame.time)
    .filter((time: number): boolean => time > 0 && time < motion.duration)
    .sort((a: number, b: number): number => a - b);
  const times: number[] = ascending([
    ...prepareWindowSampleTimes(
      0,
      motion.duration,
      sampleRate,
    ),
    ...branchTimes,
  ]);
  // Both lists ascend, so one walk meets every branch time on the grid.
  const branches: number[] = [];
  let branch: number = 0;
  for (let index: number = 0; index < times.length; ++index) {
    while (branch < branchTimes.length && branchTimes[branch]! < times[index]!)
      ++branch;
    if (branchTimes[branch] === times[index]) branches.push(index);
  }
  return { times, branches };
}

/**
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
  const rotation: boolean = AutoMovieEngineResolve.channelIsRotation(
    track.channel,
  );
  const width: number = rotation ? 4 : 3;
  const rows: readonly number[][] = times.map(
    (_: number, index: number): number[] =>
      values.slice(width * index, width * index + width),
  );
  const knots: number[] = selectMotionKnots(
    times.length,
    branches,
    (from: number, to: number): MotionKnotSegment => {
      const left: number[] = rows[from]!;
      const right: number[] = rows[to]!;
      const start: number = times[from]!;
      const span: number = times[to]! - start;
      const read = rotation
        ? prepareSlerpChannelValues(left, right)
        : prepareLerpChannelValues(left, right);
      return (sample: number): number => {
        const u: number = (times[sample]! - start) / span;
        const source: number[] = rows[sample]!;
        return rotation
          ? geodesicDegrees(read(u), source) /
              tolerance.rotation
          : transformDistance(read(u), source) /
              tolerance.translation;
      };
    },
  );
  return {
    ...track,
    times: knots.map((index: number): number => times[index]!),
    values: knots.flatMap((index: number): number[] => rows[index]!),
  };
}

/**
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

/**
 * The distance between two XYZ points, metres.
 */
function transformDistance(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
}

/**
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

/**
 * A skeleton bone and whether a motion's keys articulate it.
 */
interface IClipBone {
  bone: IAutoMovieBone;
  articulated: boolean;
}

/**
 * Bake admitted clinical motion into general node tracks at a positive sample
 * rate, default24Hz, with matching rig clinical tables. Full local bone
 * rotations and rigid root translation/rotation reproduce FK at bake times;
 * bone/root scale is ignored as in resolvePose, expressions are omitted, and
 * inter-sample quaternion interpolation approximates clinical easing rather
 * than preserving it exactly. An optional tolerance keeps per track only the
 * bake samples, plus the motion's keyframe times, that its playback needs to
 * stay within the bound at every one of them.
 */
export function motionToClip(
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

  // Each skeleton bone in declaration order and whether the keys articulate
  // it: a key's bone resolves to its first record where the key enters.
  const entries: IClipBone[] = skeleton.bones.map(
    (bone: IAutoMovieBone): IClipBone => ({ bone, articulated: false }),
  );
  // The first entry of each bone, by the bone's index.
  const entryOf: (IClipBone | undefined)[] = [];
  for (const each of entries) {
    const index: number = AutoMovieEngineBoneIndex[each.bone.bone];
    if (entryOf[index] === undefined) entryOf[index] = each;
  }
  let hasRoot: boolean = false;
  for (const frame of motion.keyframes) {
    for (const joint of frame.pose.joints) {
      const entry: IClipBone | undefined =
        entryOf[AutoMovieEngineBoneIndex[joint.bone]];
      if (entry === undefined)
        throw new Error(
          `motionToClip motion "${motion.id}" articulates bone "${joint.bone}" that skeleton "${skeleton.id}" does not have`,
        );
      entry.articulated = true;
    }
    if (frame.pose.root !== null) hasRoot = true;
  }
  const tracked: readonly IAutoMovieBone[] = entries
    .filter(({ articulated }: IClipBone): boolean => articulated)
    .map(({ bone }: IClipBone): IAutoMovieBone => bone);

  const nodes: IAutoMovieNode[] = AutoMovieEngineResolve.lowerSkeletonNodes({
    skeleton,
    prefix,
  });
  const jointAxes: Partial<
    Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>
  > = skeletonJointAxes(skeleton, props.jointAxes);
  const tolerance: IAutoMovieMotionKeyTolerance | undefined = props.tolerance;
  const grid: IReferenceGrid =
    tolerance === undefined
      ? {
          times: prepareWindowSampleTimes(
            0,
            motion.duration,
            sampleRate,
          ),
          branches: [],
        }
      : referenceGrid(motion, sampleRate);
  const times: number[] = grid.times;
  const samplePose: (t: number) => IAutoMoviePose = prepareSamplePose(motion);
  const samples: IAutoMoviePose[] = times.map(
    (time: number): IAutoMoviePose => samplePose(time),
  );
  // Each sample's first record of every tracked bone, in the tracked order:
  // a sampled pose's bones resolve where the sample enters.
  const trackedAt: number[] = tracked.map(
    (bone: IAutoMovieBone): number => AutoMovieEngineBoneIndex[bone.bone],
  );
  const posed: readonly (IAutoMovieJointPose | undefined)[][] = samples.map(
    ({ joints }: IAutoMoviePose): (IAutoMovieJointPose | undefined)[] => {
      const first: (IAutoMovieJointPose | undefined)[] = [];
      for (const joint of joints) {
        const index: number = AutoMovieEngineBoneIndex[joint.bone];
        if (first[index] === undefined) first[index] = joint;
      }
      return trackedAt.map(
        (index: number): IAutoMovieJointPose | undefined => first[index],
      );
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
  for (const [index, bone] of tracked.entries()) {
    const compose: (joint: IAutoMovieJointPose) => IAutoMovieQuaternion =
      prepareJointToQuaternion(
        jointAxes[bone.bone],
        props.restFrames?.[bone.bone],
      );
    const values: number[] = [];
    for (const joints of posed) {
      const joint: IAutoMovieJointPose | undefined = joints[index];
      const articulation: IAutoMovieQuaternion =
        joint === undefined
          ? AutoMovieEngineQuaternion.identity()
          : compose(joint);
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
