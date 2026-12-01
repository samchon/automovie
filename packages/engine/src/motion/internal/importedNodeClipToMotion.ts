import type {
  AutoMovieHumanoidBone,
  AutoMovieInterpolation,
  IAutoMovieImportedNodeBoneMapping,
  IAutoMovieImportedNodeMotionProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieMotionKeyTolerance,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSampledChannel,
  IAutoMovieSkeleton,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineHumanoidJointAxes } from "../../kinematics/AutoMovieEngineHumanoidJointAxes";
import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../../math/AutoMovieEngineTransform";
import { AutoMovieEngineHumanoidRestFrame } from "../../rom/AutoMovieEngineHumanoidRestFrame";
import { AutoMovieEngineRomTolerance } from "../../rom/AutoMovieEngineRomTolerance";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { AutoMovieEngineMotionSampling } from "../AutoMovieEngineMotionSampling";
import { selectMotionKnots } from "./selectMotionKnots";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineSequence } from "../../resolve/AutoMovieEngineSequence";

/*
 * Lower admitted imported node tracks into clinical keyframes at the sorted
 * union of source key times. Every mapped node needs a rotation track; only
 * hips translation is supported, all tracks share step, linear or cubic-spline
 * interpolation, and unsupported/missing/duplicate content throws. Key
 * orientations are retained within clinical inversion tolerance; inter-key
 * linear clinical interpolation generally differs from quaternion slerp.
 *
 * A cubic-spline clip is read through the engine's own sampler, which is the
 * glTF 2.0 cubic Hermite: each key interval scales its tangents, and a
 * rotation is normalized after the component-wise cubic. A clinical keyframe
 * eases linearly to the next, so the source keys alone cannot follow the
 * cubic between them. The keyframes are therefore knots selected on a
 * reference grid (`selectMotionKnots`): the source key times always, and any
 * grid sample where the product's own clinical sampling of the neighbouring
 * keyframes leaves the tolerance of the source.
 */
export function importedNodeClipToMotion(
  props: IAutoMovieImportedNodeMotionProps,
): IAutoMovieMotion {
  if (props.mapping.length === 0)
    throw new Error(
      "imported motion requires an explicit node-to-bone mapping",
    );

  const sourceBones: (IAutoMovieSkeleton["bones"][number] | undefined)[] = [];
  for (const bone of props.sourceSkeleton.bones) {
    if (sourceBones[AutoMovieEngineBoneIndex[bone.bone]] !== undefined)
      throw new Error(
        `imported motion source skeleton repeats bone "${bone.bone}"`,
      );
    sourceBones[AutoMovieEngineBoneIndex[bone.bone]] = bone;
    prepareUnitQuaternion(`${bone.bone} rest`)(
      [
        bone.rest.rotation.x,
        bone.rest.rotation.y,
        bone.rest.rotation.z,
        bone.rest.rotation.w,
      ],
      0,
    );
  }
  for (const [index, entry] of props.mapping.entries()) {
    const earlier: readonly IAutoMovieImportedNodeBoneMapping[] =
      props.mapping.slice(0, index);
    if (earlier.some((other): boolean => other.node === entry.node))
      throw new Error(`imported motion mapping repeats node "${entry.node}"`);
    if (earlier.some((other): boolean => other.bone === entry.bone))
      throw new Error(`imported motion mapping repeats bone "${entry.bone}"`);
    if (sourceBones[AutoMovieEngineBoneIndex[entry.bone]] === undefined)
      throw new Error(
        `imported motion mapping bone "${entry.bone}" is absent from source skeleton "${props.sourceSkeleton.id}"`,
      );

  }

  // Each mapped node's tracks, by their position in the clip.
  const rotations: (number | undefined)[] = [];
  const translations: (number | undefined)[] = [];
  let interpolation: AutoMovieInterpolation | null = null;
  for (const [position, track] of props.clip.tracks.entries()) {
    if (track.channel.kind !== "node")
      throw new Error("imported humanoid motion supports only node channels");
    const key: string = AutoMovieEngineResolve.channelKey(track.channel);
    const { node } = track.channel;
    const mapped: number = props.mapping.findIndex(
      (entry: IAutoMovieImportedNodeBoneMapping): boolean => entry.node === node,
    );
    const placed: (number | undefined)[] =
      track.channel.path === "translation"
        ? translations
        : track.channel.path === "rotation"
          ? rotations
          : [];
    if (placed[mapped] !== undefined)
      throw new Error(`imported motion repeats channel "${key}"`);
    const bone: AutoMovieHumanoidBone | undefined = props.mapping[mapped]?.bone;
    if (bone === undefined)
      throw new Error(
        `imported motion node "${track.channel.node}" has no explicit bone mapping`,
      );
    if (track.channel.path === "scale" || track.channel.path === "weights")
      throw new Error(
        `imported motion ${track.channel.path} channel "${key}" cannot be represented by a clinical pose`,
      );
    if (track.channel.path === "translation" && bone !== "hips")
      throw new Error(
        `imported motion translation channel "${key}" must map to hips`,
      );
    if (interpolation !== null && track.interpolation !== interpolation)
      throw new Error(
        "imported motion channels use different interpolation laws that one clinical keyframe cannot preserve",
      );
    interpolation = track.interpolation;
    placed[mapped] = position;
  }
  if (interpolation === null)
    throw new Error("imported motion clip has no mapped channels");
  const law: AutoMovieInterpolation = interpolation;

  // Bone identities are already unique, so they alone define the stable order.
  const orderedMapping: readonly IOrdered[] = props.mapping
    .map(
      (entry: IAutoMovieImportedNodeBoneMapping, index: number): IOrdered => ({
        entry,
        rotation: rotations[index],
        translation: translations[index],
      }),
    )
    .sort((left: IOrdered, right: IOrdered): number =>
      AutoMovieEngineText.compareCodeUnits(left.entry.bone, right.entry.bone),
    );
  const bones: readonly IMappedBone[] = orderedMapping.map(
    ({ entry, rotation }: IOrdered): IMappedBone => {
      if (rotation === undefined)
        throw new Error(
          `imported motion mapped node "${entry.node}" has no rotation channel`,
        );
      const source: IAutoMovieSkeleton["bones"][number] =
        sourceBones[AutoMovieEngineBoneIndex[entry.bone]]!;
      return {
        bone: entry.bone,
        track: rotation,
        rest: source.rest.rotation,
        constraint: source.constraint,
        axes:
          source.axes ??
          props.sourceJointAxes?.[entry.bone] ??
          AutoMovieEngineHumanoidJointAxes[entry.bone],
        frame:
          props.sourceRestFrames?.[entry.bone] ??
          AutoMovieEngineHumanoidRestFrame[entry.bone],
        admit: prepareUnitQuaternion(entry.node),
      };
    },
  );

  const keyTimes: number[] = props.clip.tracks
    .flatMap((track: IAutoMovieTrack): number[] => track.times)
    .sort((left: number, right: number): number => left - right)
    .filter(
      (time, index, sorted): boolean =>
        index === 0 || time !== sorted[index - 1],
    );
  if (keyTimes.length < 2)
    throw new Error(
      "imported motion needs at least two distinct authored key times",
    );

  const hips: IOrdered | undefined = orderedMapping.find(
    ({ entry }: IOrdered): boolean => entry.bone === "hips",
  );
  const rootTrack: number | undefined = hips?.translation;
  const readRoot: (
    sampled: readonly IAutoMovieSampledChannel[],
  ) => IAutoMovieTransform | null =
    rootTrack === undefined
      ? (): null => null
      : prepareRoot(
          rootTrack,
          sourceBones[AutoMovieEngineBoneIndex.hips]!.rest.translation,
        );
  const readers: readonly ILowerBone[] = bones.map(prepareLowerBone);

  // A clinical keyframe cannot ease by a cubic, so a cubic-spline clip lowers
  // to linearly eased keyframes and gains the knots its bound needs.
  const easing: IAutoMovieKeyframe["easing"] =
    law === "step" ? "step" : "linear";
  function lower(time: number): ILowered {
    // One sampled channel for each track of the clip, in its order.
    const sampled: IAutoMovieSampledChannel[] = [
      ...AutoMovieEngineSequence.sampleClip(props.clip, time).values(),
    ];
    const lowered: readonly ILoweredBone[] = readers.map(
      (read: ILowerBone): ILoweredBone => read(sampled, time),
    );
    return {
      keyframe: {
        time,
        pose: {
          skeleton: props.sourceSkeleton.id,
          root: readRoot(sampled),
          joints: lowered.map(
            ({ joint }: ILoweredBone): IAutoMovieJointPose => joint,
          ),
        },
        expression: null,
        easing,
        bezier: null,
      },
      rotations: lowered.map(
        ({ rotation }: ILoweredBone): IAutoMovieQuaternion => rotation,
      ),
    };
  }

  const motion: IAutoMovieMotion = {
    id: props.motionId,
    skeleton: props.sourceSkeleton.id,
    duration: props.clip.duration,
    loop: props.clip.loop,
    keyframes: [],
    gaitCycle: null,
  };
  if (law !== "cubicspline") {
    motion.keyframes = keyTimes.map(
      (time: number): IAutoMovieKeyframe => lower(time).keyframe,
    );
    return motion;
  }

  // The reference grid: every source key, a branch knot, and each key
  // interval subdivided at the reference rate.
  const rate: number = props.sampleRate ?? DEFAULT_SAMPLE_RATE;
  const tolerance: IAutoMovieMotionKeyTolerance =
    props.tolerance ?? DEFAULT_TOLERANCE;
  const grid: number[] = [keyTimes[0]!];
  const branches: number[] = [0];
  for (let key: number = 1; key < keyTimes.length; ++key) {
    const window: number[] = AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
      keyTimes[key - 1]!,
      keyTimes[key]!,
      rate,
    );
    for (let index: number = 1; index < window.length; ++index)
      grid.push(window[index]!);
    branches.push(grid.length - 1);
  }
  const candidates: ILowered[] = grid.map(lower);
  const localOf: (pose: IAutoMoviePose) => readonly IAutoMovieQuaternion[] =
    prepareLocals(bones);
  const knots: number[] = selectMotionKnots(
    grid.length,
    branches,
    (from: number, to: number): selectMotionKnots.ISegment => {
      const poseAt: (t: number) => IAutoMoviePose =
        AutoMovieEngineMotionSampling.prepareSamplePose({
          ...motion,
          keyframes: [candidates[from]!.keyframe, candidates[to]!.keyframe],
        });
      return (sample: number): number => {
        const source: ILowered = candidates[sample]!;
        const pose: IAutoMoviePose = poseAt(grid[sample]!);

        // A zero error over a zero bound is NaN, which never exceeds; the
        // comparison, unlike Math.max, leaves it out instead of spreading it.
        let excess: number = 0;
        for (const [index, local] of localOf(pose).entries()) {
          const ratio: number =
            (AutoMovieEngineQuaternion.angle(
              local,
              source.rotations[index]!,
            ) *
              180) /
            Math.PI /
            tolerance.rotation;
          if (ratio > excess) excess = ratio;
        }
        const root: IAutoMovieTransform | null = source.keyframe.pose.root;
        if (root !== null) {
          const at: IAutoMovieVector3 = pose.root!.translation;
          const ratio: number =
            Math.hypot(
              at.x - root.translation.x,
              at.y - root.translation.y,
              at.z - root.translation.z,
            ) / tolerance.translation;
          if (ratio > excess) excess = ratio;
        }
        return excess;
      };
    },
  );
  motion.keyframes = knots.map(
    (index: number): IAutoMovieKeyframe => candidates[index]!.keyframe,
  );
  return motion;
}

/*
 * The reference rate of a cubic-spline clip's grid, samples per second.
 */
const DEFAULT_SAMPLE_RATE: number = 120;

/*
 * The default bound of a cubic-spline lowering: the resolution to which the
 * engine resolves a joint's angle, and 0.1 mm, finer than every clearance and
 * contact verdict, which read millimetres.
 */
const DEFAULT_TOLERANCE: IAutoMovieMotionKeyTolerance = {
  rotation: AutoMovieEngineRomTolerance,
  translation: 1e-4,
};

/*
 * One source instant lowered.
 */
interface ILowered {
  /*
   * The clinical keyframe at that instant.
   */
  keyframe: IAutoMovieKeyframe;

  /*
   * Per mapped bone in canonical order, the source's local rotation the
   * keyframe's joint was decomposed from.
   */
  rotations: IAutoMovieQuaternion[];
}

/*
 * A mapping entry with its tracks' positions in the clip.
 */
interface IOrdered {
  entry: IAutoMovieImportedNodeBoneMapping;
  rotation: number | undefined;
  translation: number | undefined;
}

/*
 * One mapped bone, in canonical order.
 */
interface IMappedBone {
  bone: AutoMovieHumanoidBone;

  /*
   * Its rotation track, by its position in the clip.
   */
  track: number;

  /*
   * Its rest rotation.
   */
  rest: IAutoMovieQuaternion;

  constraint: IAutoMovieSkeleton["bones"][number]["constraint"];
  axes: IAutoMovieJointAxes | undefined;
  frame: IAutoMovieRestFrame | undefined;

  /*
   * A sampled rotation of its node, refused unless of unit length.
   */
  admit: (value: readonly number[], t: number) => IAutoMovieQuaternion;
}

/*
 * One bone's clinical joint and the source's local rotation it was decomposed
 * from.
 */
interface ILoweredBone {
  joint: IAutoMovieJointPose;
  rotation: IAutoMovieQuaternion;
}

/*
 * One bone lowered from the clip's sampled channels at a second.
 */
interface ILowerBone {
  (sampled: readonly IAutoMovieSampledChannel[], t: number): ILoweredBone;
}

function prepareLowerBone({
  bone,
  track,
  rest,
  constraint,
  axes,
  frame,
  admit,
}: IMappedBone): ILowerBone {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(rest);
  const decompose: (
    relative: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematics.prepareDecomposeJointRotation(axes, frame, {
      bone,
      constraint: AutoMovieEngineKinematics.getConstraint(bone, constraint),
    });
  return (
    sampled: readonly IAutoMovieSampledChannel[],
    t: number,
  ): ILoweredBone => {
    const rotation: IAutoMovieQuaternion = admit(sampled[track]!.value, t);
    return {
      joint: {
        bone,
        ...decompose(AutoMovieEngineQuaternion.multiply(inverse, rotation)),
      },
      rotation,
    };
  };
}

/*
 * A reader of each mapped bone's local rotation in a pose that holds a joint of
 * every one, the last where it holds several.
 */
function prepareLocals(
  bones: readonly IMappedBone[],
): (pose: IAutoMoviePose) => readonly IAutoMovieQuaternion[] {
  const composers: readonly AutoMovieEngineKinematicsJointRotation.IComposer[] =
    bones.map(
      ({
        axes,
        frame,
      }: IMappedBone): AutoMovieEngineKinematicsJointRotation.IComposer =>
        AutoMovieEngineKinematics.prepareJointToQuaternion(axes, frame),
    );
  const places: readonly number[] = bones.map(
    ({ bone }: IMappedBone): number => AutoMovieEngineBoneIndex[bone],
  );
  return (pose: IAutoMoviePose): readonly IAutoMovieQuaternion[] => {
    const joints: (IAutoMovieJointPose | undefined)[] = [];
    for (const joint of pose.joints)
      joints[AutoMovieEngineBoneIndex[joint.bone]] = joint;
    return bones.map(
      ({ rest }: IMappedBone, index: number): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.multiply(
          rest,
          composers[index]!(joints[places[index]!]!),
        ),
    );
  };
}

/*
 * A reader of the root from the clip's sampled channels.
 */
function prepareRoot(
  track: number,
  rest: IAutoMovieVector3,
): (sampled: readonly IAutoMovieSampledChannel[]) => IAutoMovieTransform {
  return (sampled: readonly IAutoMovieSampledChannel[]): IAutoMovieTransform => {
    const value: readonly number[] = sampled[track]!.value;
    return AutoMovieEngineTransform.of(
      {
        x: value[0]! - rest.x,
        y: value[1]! - rest.y,
        z: value[2]! - rest.z,
      },
      { x: 0, y: 0, z: 0, w: 1 },
    );
  };
}

/*
 * A reader of a node's sampled rotation, refused unless of unit length.
 */
function prepareUnitQuaternion(
  node: string,
): (value: readonly number[], t: number) => IAutoMovieQuaternion {
  return (value: readonly number[], t: number): IAutoMovieQuaternion => {
    const quaternion: IAutoMovieQuaternion = {
      x: value[0]!,
      y: value[1]!,
      z: value[2]!,
      w: value[3]!,
    };
    const squaredLength: number =
      quaternion.x * quaternion.x +
      quaternion.y * quaternion.y +
      quaternion.z * quaternion.z +
      quaternion.w * quaternion.w;
    if (Math.abs(squaredLength - 1) > 1e-6)
      throw new Error(
        `imported motion node "${node}" quaternion at ${t} must be unit length`,
      );
    return quaternion;
  };
}
