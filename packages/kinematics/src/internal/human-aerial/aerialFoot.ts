import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { supportSocket } from "../human-support/supportSocket";
import type { IRig } from "../performance/retainedRigs";
import { levelHeading } from "./levelHeading";

const UP: Vector = { x: 0, y: 1, z: 0 };

/** Degrees that a heel rises about the ball at most, the range that a push declares. */
const HEEL: number = 45;

/**
 * Lay one sole on the surface under it and measure how far its leg lets the hip
 * down, and how far the heel rises when the body leaves on a slant.
 *
 * ozz-animation 744eb9d99f src/animation/runtime/ik_two_bone_job.cc:174-214,
 * test/animation/runtime/ik_two_bone_job_tests.cc:264-365. Clinical knee
 * flexion is the supplement of the interior angle of the two-link triangle.
 *
 * @param frame The root that the feet stand under.
 * @param plane The surface, +Y its normal, or the mark for this very foot.
 * @param travel Metres that the root moves while the foot stays.
 * @param heel Degrees of heel rise at the end; as far as the leg needs when absent.
 */
export function aerialFoot(
  rig: IRig,
  bones: IAutoMovieResolvedBones,
  side: Side,
  frame: Frame,
  plane: { readonly frame: Frame; readonly mark: boolean },
  travel: Vector,
  heel?: number,
) {
  const foot = bones[Index[`${side}Foot`]];
  const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
  const knee = bones[Index[`${side}LowerLeg`]]?.worldPosition;
  const suffix = side === "left" ? "Left" : "Right";
  const sole = supportSocket(rig, bones, `${side}Foot`, "sole" + suffix);
  const ball = supportSocket(rig, bones, `${side}Foot`, "ball" + suffix);
  if (!foot || !hip || !knee || !sole) return null;
  const stood: Frame = Rigid.prepareCompose(frame)(Rigid.bone(foot));
  const below: Vector = Rigid.preparePoint(stood)(sole.position);
  const normal: Vector = Q.rotateVector(plane.frame.rotation, UP);
  const site: Vector = plane.mark ? plane.frame.position : { ...below,
    y: below.y + V.dot(V.subtract(plane.frame.position, below), normal) / normal.y };
  const under: Vector = Q.rotateVector(Q.multiply(stood.rotation, sole.rotation), { x: 0, y: -1, z: 0 });
  const rotation: Rotation = Q.multiply(MathOps.rotationBetween(under, normal), stood.rotation);
  const ankle: Frame = { rotation, position: V.subtract(site, Q.rotateVector(rotation, sole.position)) };

  const level: Rotation = levelHeading(frame.rotation);
  const back: Rotation = Q.inverse(level);
  const thigh: number = V.distance(hip, knee);
  const shin: number = V.distance(knee, foot.worldPosition);
  const reach: number = thigh + shin;
  const leg: Vector = Q.rotateVector(back, V.subtract(Rigid.preparePoint(frame)(hip), ankle.position));
  const pole: Vector = Q.rotateVector(frame.rotation, { ...hip, z: hip.z + thigh });
  const drift: Vector = Q.rotateVector(back, travel);
  function flexion(bone: Bone): number | undefined {
    const constraint = rig.skeleton?.bones.find((row) => row.bone === bone)?.constraint ?? null;
    return (rig.human ? Rom.readJointRomConstraint(bone, constraint) : constraint)?.flexion?.max;
  }
  const ankleLimit = flexion(`${side}Foot`);
  // With the sole planted the most forward possible knee sits on the
  // ankle's flexion ray. Intersect the thigh circle with the low hip
  // height, or use both joint angles directly for a prescribed knee.
  function lowPoint(depth: number, kneeAngle?: number) {
    if (ankleLimit === undefined || !(ankleLimit > 0 && ankleLimit < 90)) return undefined;
    const ankle = ankleLimit * Q.DEG2RAD;
    const height = leg.y - shin * Math.cos(ankle);
    const offset = shin * Math.sin(ankle) - leg.z;
    const across = height - depth;
    const horizontal = kneeAngle === undefined ? Math.sqrt(Math.max(0, (thigh - across) * (thigh + across)))
      : thigh * Math.sin(kneeAngle * Q.DEG2RAD - ankle);
    if (!(horizontal > offset && horizontal < thigh)) return undefined;
    const vertical = Math.sqrt((thigh - horizontal) * (thigh + horizontal));
    return { back: horizontal - offset, depth: height - vertical, slope: vertical / horizontal };
  }
  /** Metres that the hip sinks when the knee flexes to an angle after a share of the travel. */
  function compression(angle: number, share: number): number {
    const x: number = leg.x + drift.x * share;
    const z: number = leg.z + drift.z * share;
    const radius: number = Math.hypot(thigh + shin * Math.cos(angle * Q.DEG2RAD), shin * Math.sin(angle * Q.DEG2RAD));
    const ratio: number = Math.min(1, Math.hypot(x, z) / radius);
    return Math.max(0, leg.y - radius * Math.sqrt((1 - ratio) * (1 + ratio)));
  }
  const flat = { site, socket: sole.position, frame: ankle };
  const measured = { side, pole, flat, compression, lowPoint, knee: flexion(`${side}LowerLeg`) };
  const final: Vector = V.add(leg, drift);
  const still = { ...measured, heel: 0, pivot: flat, at: () => ankle, rotate: () => ankle.rotation };
  if (!ball || (heel === undefined && V.length(final) <= reach + Tolerance.FILM_REFINEMENT)) return still;
  const centre: Vector = Rigid.preparePoint(ankle)(ball.position);
  // In the sagittal plane the ankle moves on a circle about the ball.
  // Intersect that circle with the hip's reach sphere. The first positive
  // pitch raises the heel just enough to keep the ball planted at release.
  // Out of the sphere altogether it takes the pitch that comes nearest.
  const radius: Vector = Q.rotateVector(Q.multiply(back, rotation), V.scale(ball.position, -1));
  const line: Vector = V.add(final, radius);
  const dot: number = line.y * radius.y + line.z * radius.z;
  const cross: number = line.z * radius.y - line.y * radius.z;
  const chord: number = (V.dot(line, line) + V.dot(radius, radius) - reach ** 2) / 2 - line.x * radius.x;
  const nearest: number = Math.acos(Math.max(-1, Math.min(1, chord / Math.hypot(dot, cross))));
  const degrees: number = heel ?? Math.max(0, Math.min(HEEL, (Math.atan2(cross, dot) - nearest) / Q.DEG2RAD));
  if (degrees === 0) return still;
  const pitch = Q.prepareAxisAngle(Q.rotateVector(level, { x: 1, y: 0, z: 0 }));
  function rotate(share: number): Rotation {
    return Q.multiply(pitch(degrees * share), ankle.rotation);
  }
  function at(share: number): Frame {
    const turned: Rotation = rotate(share);
    return { rotation: turned, position: V.subtract(centre, Q.rotateVector(turned, ball!.position)) };
  }
  return { ...measured, heel: degrees, at, rotate, pivot: { site: centre, socket: ball.position, frame: at(1) } };
}
