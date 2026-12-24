import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResolvedBones,
  AutoMovieHumanSide as Side,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { supportSocket } from "../human-support/supportSocket";
import type { IRig } from "../performance/retainedRigs";

// ozz-animation 744eb9d99f src/animation/runtime/ik_two_bone_job.cc:174-214,
// test/animation/runtime/ik_two_bone_job_tests.cc:264-365. Clinical knee
// flexion is the supplement of the interior angle of the two-link triangle.
export function aerialFoot(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  side: Side,
  frame: Frame,
  travel: Vector,
  heel?: number,
) {
  const foot = bones[Index[`${side}Foot`]];
  const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
  const knee = bones[Index[`${side}LowerLeg`]]?.worldPosition;
  const suffix = side === "left" ? "Left" : "Right";
  const sole = supportSocket(rig, bones, `${side}Foot`, "sole" + suffix);
  if (!foot || !hip || !knee || !sole) return null;
  const ankle: Frame = Rigid.prepareCompose(frame)(Rigid.bone(foot));
  const site: Vector = Rigid.preparePoint(ankle)(sole.position);
  const thigh: number = V.distance(hip, knee);
  const shin: number = V.distance(knee, foot.worldPosition);
  const reach: number = thigh + shin;
  const leg: Vector = V.subtract(hip, foot.worldPosition);
  if (!(thigh > 0 && shin > 0 && reach <= Number.MAX_VALUE && leg.y > 0 &&
      Math.abs(site.y - frame.position.y) <= Tolerance.FILM_SITE)) return null;
  const pole: Vector = Q.rotateVector(frame.rotation, {
    ...hip,
    z: hip.z + thigh,
  });
  const drift: Vector = Q.rotateVector(Q.inverse(frame.rotation), travel);
  const name = side === "left" ? "leftFoot" : "rightFoot";
  const constraint = rig.skeleton?.bones.find((bone) => bone.bone === name)?.constraint ??
    null;
  const ankleLimit = (rig.human
    ? Rom.readJointRomConstraint(name, constraint)
    : constraint)?.flexion?.max;
  // With the sole planted the most forward possible knee sits on the
  // ankle's flexion ray. Intersect the thigh circle with the low hip
  // height, or use both joint angles directly for a prescribed knee.
  function lowPoint(depth: number, kneeAngle?: number) {
    if (ankleLimit === undefined || !(ankleLimit > 0 &&
      ankleLimit < 90))
      return undefined;
    const ankle = ankleLimit * Q.DEG2RAD;
    const height = leg.y - shin * Math.cos(ankle);
    const offset = shin * Math.sin(ankle) - leg.z;
    const horizontal = kneeAngle === undefined
      ? Math.sqrt(thigh ** 2 - (height - depth) ** 2)
      : thigh * Math.sin(kneeAngle * Q.DEG2RAD - ankle);
    if (!(horizontal > offset && horizontal < thigh)) return undefined;
    const vertical = Math.sqrt(thigh ** 2 - horizontal ** 2);
    return {
      back: horizontal - offset,
      depth: height - vertical,
      slope: vertical / horizontal,
    };
  }
  function compression(angle: number, share: number): number {
    const x: number = leg.x + drift.x * share;
    const z: number = leg.z + drift.z * share;
    const radius: number = Math.hypot(
      thigh + shin * Math.cos(angle * Q.DEG2RAD),
      shin * Math.sin(angle * Q.DEG2RAD),
    );
    const ratio: number = Math.hypot(x, z) / radius;
    return leg.y - radius * Math.sqrt((1 - ratio) * (1 + ratio));
  }
  const flat = { site, socket: sole.position, frame: ankle };
  const final: Vector = V.add(leg, drift);
  if (
    heel === undefined &&
    V.length(final) <= reach + Tolerance.FILM_REFINEMENT
  )
    return { side, pole, flat, compression, lowPoint, heel: 0, pivot: flat, at: () => ankle, rotate: () => ankle.rotation };
  const ball = supportSocket(rig, bones, `${side}Foot`, "ball" + suffix);
  if (!ball) return null;
  const centre: Vector = Rigid.preparePoint(ankle)(ball.position);
  if (!(Math.abs(centre.y - frame.position.y) <=
    Tolerance.FILM_SITE))
    return null;
  // In the sagittal plane the ankle moves on a circle about the ball.
  // Intersect that circle with the hip's reach sphere. The first positive
  // pitch raises the heel just enough to keep the ball planted at release.
  const radius: Vector = Q.rotateVector(
    foot.worldRotation,
    V.scale(ball.position, -1),
  );
  const line: Vector = V.add(final, radius);
  const dot: number = line.y * radius.y + line.z * radius.z;
  const cross: number = line.z * radius.y - line.y * radius.z;
  const chord: number = (V.dot(line, line) + V.dot(radius, radius) -
    reach ** 2) / 2 -
    line.x * radius.x;
  const degrees: number = heel ??
    (Math.atan2(cross, dot) -
    Math.acos(chord / Math.hypot(dot, cross))) / Q.DEG2RAD;
  if (!(degrees > 0 && degrees <= 45)) return null;
  const pitch = Q.prepareAxisAngle(
    Q.rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }),
  );
  function rotate(share: number): Frame["rotation"] {
    return Q.multiply(pitch(degrees * share), ankle.rotation);
  }
  function at(share: number): Frame {
    const rotation = rotate(share);
    return {
      rotation,
      position: V.subtract(centre, Q.rotateVector(rotation, ball!.position)),
    };
  }
  const released: Frame = at(1);
  const rootHip: Vector = V.add(Rigid.preparePoint(frame)(hip), travel);
  if (
    !(V.distance(rootHip, released.position) <=
    reach + Tolerance.FILM_REFINEMENT)
  )
    return null;
  return {
    side,
    pole,
    flat,
    compression,
    lowPoint,
    heel: degrees,
    at,
    rotate,
    pivot: { site: centre, socket: ball.position, frame: released },
  };
}
