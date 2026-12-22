import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { footBend } from "./footBend";
import { keepBearing } from "./keepBearing";
import { supportSocket } from "./supportSocket";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Rock a planted foot about its ball, and hold everything else that bears. */
export function prepareFootBounce(
  input: ISupportInput,
  { props }: Extract<IHumanAction.Part, { type: "footBounce" }>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row: { action, interval }, root, bones, rig, entry, joints, times } = input;
  const { side } = props;
  const start: number | undefined = times.get(props.start), end: number | undefined = times.get(props.end);
  function fail(kind: string, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding> {
    return motionFailure("motion.footBounce", kind, side, "a planted ball and a heel rocker", reason);
  }
  if (start === undefined || end === undefined || start >= end) return fail("timing", "The foot needs a positive bounce interval.");
  const foot = `${side}Foot` as const, leg = `${side}Leg` as const, toe = `${side}Toes` as const;
  const suffix: string = side === "left" ? "Left" : "Right";
  const plant: Reader.IContact | undefined = entry.find(({ part, kind }: Reader.IContact): boolean => part === foot && kind === "plant");
  const ankle: IAutoMovieResolvedBone | null | undefined = bones[Index[foot]];
  const knee: IAutoMovieResolvedBone | null | undefined = bones[Index[`${side}LowerLeg`]];
  const hip: IAutoMovieResolvedBone | null | undefined = bones[Index[`${side}UpperLeg`]];
  const ball: IAutoMovieRigidTransform | undefined = supportSocket(rig, bones, foot, "ball" + suffix);
  const heel: IAutoMovieRigidTransform | undefined = supportSocket(rig, bones, foot, "heel" + suffix);
  if (!plant || !ball || !heel || !ankle || !knee || !hip || !rig.skeleton)
    return fail("base", "The entered foot lacks a measured stationary plant.");
  const world: (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform = Rigid.prepareCompose(root);
  const frame: IAutoMovieRigidTransform = world(Rigid.bone(ankle));
  const pivot: IAutoMovieVector3 = ball.position;
  const pin: IAutoMovieVector3 = Rigid.preparePoint(frame)(pivot);
  const chord: IAutoMovieVector3 = V.subtract(heel.position, pivot);
  const span: number = end - start;
  const count: number = "count" in props ? props.count : span * props.rate;
  const angle: number = "angle" in props ? props.angle
    : (Math.asin((chord.y + props.lift) / Math.hypot(chord.y, chord.z)) - Math.atan2(chord.y, -chord.z)) / Q.DEG2RAD;
  if (!(Number.isSafeInteger(count) && count > 0 && angle > 0 && angle <= 90 && chord.z < 0))
    return fail("range", "Supply complete beats and a lift within the heel radius.");
  if (plant.support.kind === "ground" &&
      Math.abs(pin.y - (plant.support.frame?.position.y ?? plant.support.height ?? 0)) > Film.FILM_SITE)
    return fail("contact", "The ball is not on the entered ground plane.");

  const upper: IAutoMovieVector3 = world(Rigid.bone(hip)).position, middle: IAutoMovieVector3 = world(Rigid.bone(knee)).position;
  const thigh: number = V.distance(upper, middle), shin: number = V.distance(middle, frame.position);
  const hinge = rig.skeleton.bones.find(({ bone, parent }): boolean => bone === toe && parent === foot);
  const joint: IAutoMovieJointPose = joints.find(({ bone }: IAutoMovieJointPose): boolean => bone === toe) ??
    { bone: toe, flexion: 0, abduction: 0, twist: 0 };
  const held: readonly IAutoMovieJointPose[] = joints.filter(({ bone }: IAutoMovieJointPose): boolean => bone !== toe);
  const tip: IAutoMovieVector3 | undefined = hinge && rig.sites.get("ball" + suffix)?.bone === toe ? hinge.rest.translation : undefined;
  const pitch: (degrees: number) => IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  function rock(degrees: number): IAutoMovieHumanLimbGoal {
    const rotation: IAutoMovieQuaternion = Q.multiply(frame.rotation, pitch(degrees));
    // Counter-rotate the toes to keep the distal pad on the plane.
    // Drake a09e1934 math/rigid_transform.h:760-769,809-817 and
    // math/test/rigid_transform_test.cc:446-514.
    const contact: IAutoMovieVector3 = tip ? V.add(tip, Q.rotateVector(pitch(-degrees), V.subtract(pivot, tip))) : pivot;
    const position: IAutoMovieVector3 = V.subtract(pin, Q.rotateVector(rotation, contact));
    return { point: position, rotation, contact, planted: true, reach: "exact",
      bend: footBend(upper, { position, rotation }, thigh, shin, middle) };
  }
  const rest: ReturnType<typeof Sampling.prepareMinimumJerk> = Sampling.prepareMinimumJerk();
  const half: number = span / (2 * count);
  if (start >= start + half || end - half >= end) return fail("timing", "A beat has no distinct peak.");
  const [from, to]: readonly [number, number] = [start, end];
  const knots: number[] = [];
  for (let k: number = 0; k <= 2 * count; ++k) knots.push(k === 2 * count ? to : from + k * half);
  function at(second: number): ITravelPose {
    const phase: number = second <= from || second >= to ? 0 : ((second - from) / half) % 2;
    const lift: number = angle * rest.share(Math.min(phase, 2 - phase));
    return { root, velocity: ZERO, angularVelocity: ZERO, limbs: { [leg]: rock(lift) },
      joints: hinge ? [...held, { ...joint, flexion: (joint.flexion ?? 0) + lift }] : joints };
  }
  return { success: true, value: { footfalls: [], knots, at,
    contacts: [...keepBearing(input, foot), { ...plant, action, start: interval.start, end: input.end, socket: "ball" }] } };
}
