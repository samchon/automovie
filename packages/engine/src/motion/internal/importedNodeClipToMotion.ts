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
    finiteUnitQuaternion(
      [
        bone.rest.rotation.x,
        bone.rest.rotation.y,
        bone.rest.rotation.z,
        bone.rest.rotation.w,
      ],
      `${bone.bone} rest`,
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

  const keys: string[] = [];
  let interpolation: AutoMovieInterpolation | null = null;
  for (const track of props.clip.tracks) {
    if (track.channel.kind !== "node")
      throw new Error("imported humanoid motion supports only node channels");
    const key: string = AutoMovieEngineResolve.channelKey(track.channel);
    if (keys.includes(key))
      throw new Error(`imported motion repeats channel "${key}"`);
    keys.push(key);
    const { node } = track.channel;
    const bone: AutoMovieHumanoidBone | undefined = props.mapping.find(
      (entry: IAutoMovieImportedNodeBoneMapping): boolean => entry.node === node,
    )?.bone;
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
  }
  if (interpolation === null)
    throw new Error("imported motion clip has no mapped channels");
  const law: AutoMovieInterpolation = interpolation;

  // Bone identities are already unique, so they alone define the stable order.
  const orderedMapping: IAutoMovieImportedNodeBoneMapping[] = [
    ...props.mapping,
  ].sort(
    (
      left: IAutoMovieImportedNodeBoneMapping,
      right: IAutoMovieImportedNodeBoneMapping,
    ): number => AutoMovieEngineText.compareCodeUnits(left.bone, right.bone),
  );
  // Each mapped node's rotation track, by its position in the clip.
  const rotationTracks: number[] = orderedMapping.map(
    (entry: IAutoMovieImportedNodeBoneMapping): number => {
      const at: number = keys.indexOf(
        AutoMovieEngineResolve.channelKey({
          kind: "node",
          node: entry.node,
          path: "rotation",
        }),
      );
      if (at < 0)
        throw new Error(
          `imported motion mapped node "${entry.node}" has no rotation channel`,
        );
      return at;
    },
  );

  const keyTimes: number[] = props.clip.tracks
    .flatMap((track: IAutoMovieTrack): number[] => track.times)
    .sort((left: number, right: number): number => left - right)
    .filter((time, at, sorted): boolean => at === 0 || time !== sorted[at - 1]);
  if (keyTimes.length < 2)
    throw new Error(
      "imported motion needs at least two distinct authored key times",
    );

  const hips: IAutoMovieImportedNodeBoneMapping | undefined =
    orderedMapping.find(
      (entry: IAutoMovieImportedNodeBoneMapping): boolean =>
        entry.bone === "hips",
    );
  const rootTrack: number =
    hips === undefined
      ? -1
      : keys.indexOf(
          AutoMovieEngineResolve.channelKey({
            kind: "node",
            node: hips.node,
            path: "translation",
          }),
        );
  function sourceBone(
    bone: AutoMovieHumanoidBone,
  ): IAutoMovieSkeleton["bones"][number] {
    return sourceBones[AutoMovieEngineBoneIndex[bone]]!;
  }

  // A clinical keyframe cannot ease by a cubic, so a cubic-spline clip lowers
  // to linearly eased keyframes and gains the knots its bound needs.
  const easing: IAutoMovieKeyframe["easing"] =
    law === "step" ? "step" : "linear";
  function axes(bone: AutoMovieHumanoidBone): IAutoMovieJointAxes | undefined {
    return (
      sourceBone(bone).axes ??
      props.sourceJointAxes?.[bone] ??
      AutoMovieEngineHumanoidJointAxes[bone]
    );
  }
  function frame(bone: AutoMovieHumanoidBone): IAutoMovieRestFrame | undefined {
    return (
      props.sourceRestFrames?.[bone] ?? AutoMovieEngineHumanoidRestFrame[bone]
    );
  }
  function lower(time: number): ILowered {
    // One sampled channel for each track of the clip, in its order.
    const sampled: IAutoMovieSampledChannel[] = [
      ...AutoMovieEngineSequence.sampleClip(props.clip, time).values(),
    ];
    const rotations: IAutoMovieQuaternion[] = [];
    const joints: IAutoMovieJointPose[] = orderedMapping.map(
      (
        entry: IAutoMovieImportedNodeBoneMapping,
        index: number,
      ): IAutoMovieJointPose => {
        const value: number[] = sampled[rotationTracks[index]!]!.value;
        const quaternion: IAutoMovieQuaternion = finiteUnitQuaternion(
          value,
          entry.node,
          time,
        );
        rotations.push(quaternion);
        const rest: IAutoMovieQuaternion = sourceBone(entry.bone).rest.rotation;
        const relative: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(rest),
            quaternion,
          );
        const angles: IAutoMovieResolvedJointAngles =
          AutoMovieEngineKinematics.decomposeJointRotation(
            relative,
            axes(entry.bone),
            frame(entry.bone),
            {
              bone: entry.bone,
              constraint: AutoMovieEngineKinematics.getConstraint(
                entry.bone,
                sourceBone(entry.bone).constraint,
              ),
            },
          );
        return { bone: entry.bone, ...angles };
      },
    );
    return {
      keyframe: {
        time,
        pose: {
          skeleton: props.sourceSkeleton.id,
          root:
            rootTrack >= 0
              ? rootTransform(
                  sampled[rootTrack]!.value,
                  sourceBone("hips").rest.translation,
                )
              : null,
          joints,
        },
        expression: null,
        easing,
        bezier: null,
      },
      rotations,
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
    const window: number[] = AutoMovieEngineMotionSampling.windowSampleTimes(
      keyTimes[key - 1]!,
      keyTimes[key]!,
      rate,
    );
    for (let index: number = 1; index < window.length; ++index)
      grid.push(window[index]!);
    branches.push(grid.length - 1);
  }
  const candidates: ILowered[] = grid.map(lower);
  const rests: IAutoMovieQuaternion[] = orderedMapping.map(
    (entry: IAutoMovieImportedNodeBoneMapping): IAutoMovieQuaternion =>
      sourceBone(entry.bone).rest.rotation,
  );
  const knots: number[] = selectMotionKnots(
    grid.length,
    branches,
    (from: number, to: number): selectMotionKnots.ISegment => {
      const segment: IAutoMovieMotion = {
        ...motion,
        keyframes: [candidates[from]!.keyframe, candidates[to]!.keyframe],
      };
      return (sample: number): number => {
        const source: ILowered = candidates[sample]!;
        const pose: IAutoMoviePose = AutoMovieEngineMotionSampling.samplePose(
          segment,
          grid[sample]!,
        );

        // A zero error over a zero bound is NaN, which never exceeds; the
        // comparison, unlike Math.max, leaves it out instead of spreading it.
        let excess: number = 0;
        orderedMapping.forEach(
          (entry: IAutoMovieImportedNodeBoneMapping, index: number): void => {
            const local: IAutoMovieQuaternion =
              AutoMovieEngineQuaternion.multiply(
                rests[index]!,
                AutoMovieEngineKinematics.jointToQuaternion(
                  pose.joints
                    .filter(
                      (joint: IAutoMovieJointPose): boolean =>
                        joint.bone === entry.bone,
                    )
                    .at(-1)!,
                  axes(entry.bone),
                  frame(entry.bone),
                ),
              );
            const ratio: number =
              (AutoMovieEngineQuaternion.angle(
                local,
                source.rotations[index]!,
              ) *
                180) /
              Math.PI /
              tolerance.rotation;
            if (ratio > excess) excess = ratio;
          },
        );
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

function rootTransform(
  value: readonly number[],
  rest: IAutoMovieVector3,
): IAutoMovieTransform {
  return AutoMovieEngineTransform.of(
    {
      x: value[0]! - rest.x,
      y: value[1]! - rest.y,
      z: value[2]! - rest.z,
    },
    { x: 0, y: 0, z: 0, w: 1 },
  );
}

function finiteUnitQuaternion(
  value: readonly number[],
  node: string,
  time: number,
): IAutoMovieQuaternion {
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
      `imported motion node "${node}" quaternion at ${time} must be unit length`,
    );
  return quaternion;
}
