import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { footBend } from "./footBend";
import { supportSocket } from "./supportSocket";

/** Rock the ankle around the metatarsal contact, retaining the entered knee branch. */
export function prepareFootBounce(
  input: ISupportInput,
  part: Extract<IHumanAction.Part, { type: "footBounce" }>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, root, bones, rig, entry, joints, times } = input;
  const { side } = part.props;
  const start = times.get(part.props.start), end = times.get(part.props.end);
  const fail = (kind: string, reason: string) => motionFailure(
    "motion.footBounce",
    kind,
    side,
    "a planted ball and reachable heel rocker",
    reason,
  );
  if (start === undefined || end === undefined || !(start < end))
    return fail("timing", "The foot needs a positive bounce interval.");
  const foot = `${side}Foot` as const, leg = `${side}Leg` as const;
  const suffix = side === "left" ? "Left" : "Right";
  const plant = entry.find((c) => c.part === foot && c.kind === "plant");
  const ankle = bones[Index[foot]], knee = bones[Index[`${side}LowerLeg`]], hip = bones[Index[`${side}UpperLeg`]];
  const ball = supportSocket(rig, bones, foot, "ball" + suffix);
  const heel = supportSocket(rig, bones, foot, "heel" + suffix);
  const fit = prepareLimbFit(rig, leg);
  if (
    !plant ||
    !ball ||
    !heel ||
    !ankle ||
    !knee ||
    !hip ||
    !fit ||
    !rig.skeleton
  )
    return fail("base", "The entered foot lacks a measured stationary plant.");
  const world = Rigid.prepareCompose(root);
  const frame = world(Rigid.bone(ankle));
  const pin = Rigid.preparePoint(frame)(ball.position);
  const chord = V.subtract(heel.position, ball.position);
  const radius = Math.hypot(chord.y, chord.z);
  const span = end - start;
  const count = "count" in part.props
    ? part.props.count
    : span * part.props.rate;
  const angle = "angle" in part.props ? part.props.angle :
    (Math.asin((chord.y + part.props.lift) / radius) - Math.atan2(chord.y, -chord.z)) / Q.DEG2RAD;
  if (
    !(Number.isSafeInteger(count) &&
    count > 0 &&
    angle > 0 &&
    angle <= 90 &&
    chord.z < 0)
  )
    return fail("range", "Supply complete beats and a lift within the heel radius.");
  if (plant.support.kind === "ground" &&
      Math.abs(pin.y - (plant.support.frame?.position.y ?? plant.support.height ?? 0)) > Film.FILM_SITE)
    return fail("contact", "The ball is not on the entered ground plane.");
  const upper = world(Rigid.bone(hip)).position, middle = world(Rigid.bone(knee)).position;
  const thigh = V.distance(upper, middle), shin = V.distance(middle, frame.position);
  const toe = `${side}Toes` as const;
  const hinge = rig.skeleton.bones.find(
    (b) => b.bone === toe && b.parent === foot,
  );
  const joint = joints.find((j) => j.bone === toe) ??
    { bone: toe, flexion: 0, abduction: 0, twist: 0 };
  const held = joints.filter((j) => j.bone !== toe);
  const flexion = joint.flexion ?? 0;
  if (
    hinge?.constraint?.flexion &&
    flexion + angle > hinge.constraint.flexion.max
  )
    return fail("range", "The heel lift exceeds the available toe extension.");
  const tip = hinge && rig.sites.get("ball" + suffix)?.bone === toe
    ? hinge.rest.translation
    : undefined;
  const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const rocker = (degrees: number) => {
    const rotation = Q.multiply(frame.rotation, pitch(degrees));
    // Counter-rotate the toes to keep the distal pad on the plane.
    // Drake a09e1934 math/rigid_transform.h:760-769,809-817 and
    // math/test/rigid_transform_test.cc:446-514.
    const contact = tip
      ? V.add(
          tip,
          Q.rotateVector(pitch(-degrees), V.subtract(ball.position, tip)),
        )
      : ball.position;
    const position = V.subtract(pin, Q.rotateVector(rotation, contact));
    return {
      point: position,
      rotation,
      contact,
      planted: true,
      reach: "exact" as const,
      bend: footBend(upper, { position, rotation }, thigh, shin, middle),
    };
  };
  const peak = fit(
    root,
    { skeleton: rig.skeleton.id, root: null, joints: [...joints] },
    bones,
    rocker(angle),
    row.action,
  );
  if (!peak.success) return { ...peak, value: null };
  const rest = Sampling.prepareMinimumJerk();
  const half = span / (2 * count);
  const zero = { x: 0, y: 0, z: 0 };
  if (!(start < start + half &&
    end - half < end))
    return fail("timing", "A beat has no distinct peak.");
  const knots: number[] = [];
  for (let k = 0; k <= 2 * count; ++k)
    knots.push(k === 2 * count ? end : start + k * half);
  return {
    success: true,
    value: {
      contacts: [
        {
          ...plant,
          action: row.action,
          start: row.interval.start,
          end: input.end,
          socket: "ball",
        },
      ],
      footfalls: [],
      knots,
      at(second) {
        const phase = second <= start || second >= end
          ? 0
          : ((second - start) / half) % 2;
        const lift = angle * rest.share(Math.min(phase, 2 - phase));
        return {
          root,
          velocity: zero,
          angularVelocity: zero,
          joints: hinge
            ? [...held, { ...joint, flexion: flexion + lift }]
            : joints,
          limbs: { [leg]: rocker(lift) },
        };
      },
    },
  };
}
