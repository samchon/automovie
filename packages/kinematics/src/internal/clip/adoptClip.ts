import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryRomTolerance,
  AutoMovieGeometryText,
  AutoMovieGeometryTransform,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  AutoMovieInterpolation,
  IAutoMovieBone,
  IAutoMovieImportedNodeMotionProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieResult,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IAdoptedJoint } from "./IAdoptedJoint";
import { readNodeTrack } from "./readNodeTrack";

/** Lower node-local rotations through their declared rest charts, retaining every source knot. */
export function adoptClip(
  request: IAutoMovieImportedNodeMotionProps,
): IAutoMovieResult<IAutoMovieMotion, Registry.IRelative<string>, null> {
  const { clip, mapping, sourceSkeleton, motionId, sampleRate = 120 } = request;
  const rotation: number = request.tolerance?.rotation ??
    AutoMovieGeometryRomTolerance;
  const translation: number = request.tolerance?.translation ?? 0.0001;
  const mode: AutoMovieInterpolation | undefined = clip.tracks[0]?.interpolation;
  function invalid(
    reason: string,
    value: string | number = motionId,
  ): ReturnType<typeof motionFailure> {
    return motionFailure(
      "motion.adopt",
      "parameter",
      value,
      "an unambiguous, finite source rig and take",
      reason,
    );
  }
  if (!mode || clip.duration <= 0 ||
      (mode !== "step" && (sampleRate <= 0 || translation < 0 || rotation < 0)))
    return invalid("The clip lacks a usable duration, sample rate or tolerance.");
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map();
  for (const bone of sourceSkeleton.bones) {
    if (bones.has(bone.bone))
      return invalid("Duplicate source bone.", bone.bone);
    bones.set(bone.bone, bone);
  }
  const nodes: Map<string, IAutoMovieBone> = new Map();
  const roles: Set<AutoMovieHumanoidBone> = new Set();
  for (const row of mapping) {
    const bone: IAutoMovieBone | undefined = bones.get(row.bone);
    if (!bone || nodes.has(row.node) || roles.has(row.bone))
      return invalid("Invalid node mapping.", row.node);
    nodes.set(row.node, bone);
    roles.add(row.bone);
  }
  const knots: Set<number> = new Set([0, clip.duration]);
  const channels: Map<string, IAutoMovieTrack> = new Map();
  let root: IAutoMovieTrack | undefined;
  for (const track of clip.tracks) {
    const { times, channel, values, interpolation } = track;
    if (
      channel.kind !== "node" ||
      !nodes.has(channel.node) ||
      mode !== interpolation ||
      !times.length
    )
      return invalid("All channels must use one interpolation and a mapped node.");
    const width: number = channel.path === "rotation" ? 4 : 3;
    if (
      values.length !==
      times.length * width * (mode === "cubicspline" ? 3 : 1)
    )
      return invalid("A channel has invalid component data.", channel.node);
    if (channel.path === "rotation" && !channels.has(channel.node))
      channels.set(channel.node, track);
    else if (
      channel.path === "translation" &&
      !root &&
      nodes.get(channel.node)!.bone === "hips"
    )
      root = track;
    else return invalid("Only unique rotations and one hip translation are representable.", channel.node);
    let previous: number = -Infinity;
    for (const time of times) {
      if (time < 0 || time > clip.duration || time <= previous)
        return invalid("Source times must increase inside the take.", channel.node);
      previous = time;
      knots.add(time);
    }
  }
  const readers: IAdoptedJoint[] = [];
  for (const [node, source] of [...nodes].sort(([, left], [, right]) =>
    AutoMovieGeometryText.compareCodeUnits(left.bone, right.bone),
  )) {
    const track: IAutoMovieTrack | undefined = channels.get(node);
    if (!track) return invalid("A mapped node has no rotation.", node);
    const { bone, constraint } = source;
    const axes: IAutoMovieJointAxes = source.axes ?? request.sourceJointAxes?.[bone] ??
      AutoMovieGeometryHumanoidJointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes;
    if (K.validateClinicalJointAxesBasis(axes, node).length)
      return invalid("Invalid clinical basis.", node);
    const basis: IAutoMovieJointAxes = K.normalizeClinicalJointAxes(axes, node);
    const frame: IAutoMovieRestFrame | undefined = request.sourceRestFrames?.[bone] ??
      AutoMovieHumanoidRestFrame[bone];
    readers.push({
      bone,
      track,
      inverse: Q.inverse(source.rest.rotation),
      angles: Joint.prepareDecomposeJointRotation(basis, frame, {
        bone,
        constraint,
      }),
      rotation: Joint.prepareJointToQuaternionOnBasis(basis, frame),
    });
  }
  const keys: IAutoMovieKeyframe[] = [];
  const rotations: IAutoMovieQuaternion[][] = [];
  const readerCount: number = readers.length;
  const hipsRestTranslation: IAutoMovieVector3 | undefined = root
    ? bones.get("hips")!.rest.translation
    : undefined;
  function sample(time: number): boolean {
    const joints: IAutoMovieJointPose[] = new Array<IAutoMovieJointPose>(
      readerCount,
    );
    const samples: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(
      readerCount,
    );
    for (let r: number = 0; r < readerCount; ++r) {
      const reader: IAdoptedJoint = readers[r]!;
      const v: number[] = readNodeTrack(reader.track, time, 4);
      const norm: number = Math.hypot(v[0]!, v[1]!, v[2]!, v[3]!);
      // Reject degenerate or binary64-overflowing sampled quaternion norm.
      if (norm <= 0 || Math3.overflowsBinary64(norm)) return false;
      const q: IAutoMovieQuaternion = Q.multiply(reader.inverse, {
        x: v[0]! / norm,
        y: v[1]! / norm,
        z: v[2]! / norm,
        w: v[3]! / norm,
      });
      const joint: IAutoMovieJointPose = {
        bone: reader.bone,
        ...reader.angles(q),
      };
      // Reject binary64 overflow in decomposed clinical joint angles.
      if ((joint.flexion !== null && Math3.overflowsBinary64(joint.flexion)) ||
          (joint.abduction !== null &&
            Math3.overflowsBinary64(joint.abduction)) ||
          (joint.twist !== null &&
            Math3.overflowsBinary64(joint.twist))) return false;
      joints[r] = joint;
      samples[r] = q;
    }
    let transform: IAutoMovieTransform | null = null;
    if (root) {
      const v: number[] = readNodeTrack(root, time, 3);
      transform = AutoMovieGeometryTransform.identity();
      transform.translation =
        V.subtract({ x: v[0]!, y: v[1]!, z: v[2]! }, hipsRestTranslation!);
      // Reject binary64 overflow in sampled root displacement magnitude.
      if (Math3.overflowsBinary64(V.length(transform.translation)))
        return false;
    }
    rotations.push(samples);
    keys.push({
      time,
      pose: { skeleton: sourceSkeleton.id, root: transform, joints },
      expression: null,
      easing: mode === "step" ? "step" : "linear",
      bezier: null,
    });
    return true;
  }
  const ordered: number[] = [...knots].sort((a, b) => a - b);
  const keep: Set<number> = new Set([0]);
  const stack: [number, number][] = [];
  if (!sample(0)) return invalid("Invalid first pose.");
  for (let i: number = 1; i < ordered.length; i++) {
    const start: number = ordered[i - 1]!;
    const end: number = ordered[i]!;
    const count: number = mode === "step"
      ? 1
      : Math.max(1, Math.ceil((end - start) * sampleRate));
    if (keys.length + count >= 0x1_0000_0000)
      return invalid("The sample grid cannot be represented.");
    const low: number = keys.length - 1;
    for (let j: number = 1; j <= count; j++) {
      const time: number = j === count
        ? end
        : start + (end - start) * (j / count);
      if (time <= keys[keys.length -
        1]!.time || !sample(time))
        return invalid("Invalid reference pose.", time);
    }
    keep.add(low + count);
    if (count > 1) stack.push([low, low + count]);
  }
  // ozz-animation 744eb9d src/animation/offline/decimate.h:64-118 and
  // test/animation/offline/animation_optimizer_tests.cc:119-178. The metric
  // here is the worse of translation and reconstructed orientation error.
  function ratio(error: number, tolerance: number): number {
    return error === 0 ? 0 : error / tolerance;
  }
  while (stack.length) {
    const [lo, hi] = stack.pop()!;
    const a: IAutoMovieKeyframe = keys[lo]!;
    const b: IAutoMovieKeyframe = keys[hi]!;
    let split: number = lo;
    let worst: number = 1;
    for (let i: number = lo + 1; i < hi; i++) {
      const key: IAutoMovieKeyframe = keys[i]!;
      const t: number = (key.time - a.time) / (b.time - a.time);
      const w0: number = 1 - t;
      let error: number = 0;
      if (key.pose.root) {
        const p: IAutoMovieVector3 = V.add(
          V.scale(a.pose.root!.translation, w0),
          V.scale(b.pose.root!.translation, t),
        );
        error = ratio(V.distance(p, key.pose.root.translation), translation);
      }
      const rotI: IAutoMovieQuaternion[] = rotations[i]!;
      for (let index: number = 0; index < readerCount; ++index) {
        const reader: IAdoptedJoint = readers[index]!;
        const first: IAutoMovieJointPose = a.pose.joints[index]!;
        const last: IAutoMovieJointPose = b.pose.joints[index]!;
        const q: IAutoMovieQuaternion = reader.rotation({
          bone: reader.bone,
          flexion: first.flexion! * w0 + last.flexion! * t,
          abduction: first.abduction! * w0 + last.abduction! * t,
          twist: first.twist! * w0 + last.twist! * t,
        });
        error =
          Math.max(error, ratio(Q.angle(q, rotI[index]!) / Q.DEG2RAD, rotation));
      }
      if (error > worst) {
        worst = error;
        split = i;
      }
    }
    if (split !== lo) {
      keep.add(split);
      if (split > lo + 1) stack.push([lo, split]);
      if (hi > split + 1) stack.push([split, hi]);
    }
  }
  return {
    success: true,
    value: {
      id: motionId,
      skeleton: sourceSkeleton.id,
      duration: clip.duration,
      loop: clip.loop,
      keyframes: keys.filter((_, i) => keep.has(i)),
    },
  };
}
