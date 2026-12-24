import {
  AutoMovieGeometryHumanoidJointAxes as Axes,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom as Range,
  AutoMovieHumanoidRestFrame as Rest,
} from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { prepareLimbIK } from "../limb-ik/prepareLimbIK";
import type { IRig } from "../performance/retainedRigs";
import type { IStrikePlan } from "./IStrikePlan";

/** A locked wrist extends the elbow's second link up to the actual striking point. */
export function prepareBracedHand(
  rig: IRig | undefined, side: AutoMovieHumanSide, posture: NonNullable<IStrikePlan["brace"]>, point: Vector,
  actor: Reader.ISubject | undefined, hit: Vector, finish: Vector,
) {
  const collar = `${side}Shoulder` as const, upper = `${side}UpperArm` as const;
  const lower = `${side}LowerArm` as const, end = `${side}Hand` as const;
  const skeleton = rig?.skeleton;
  const resolve = rig?.resolve;
  if (!skeleton || !resolve || !rig.human) return;
  const wrist = skeleton.bones.find((bone) => bone.bone === end);
  const elbow = skeleton.bones.find((bone) => bone.bone === lower);
  const shoulder = skeleton.bones.find((bone) => bone.bone === collar);
  if (
    !wrist ||
    !elbow ||
    !shoulder ||
    wrist.parent !== lower ||
    elbow.parent !== upper
  )
    return;
  const wristAxes = wrist.axes ??
    Axes[end], elbowAxes = elbow.axes ??
    Axes[lower];
  const collarAxes = shoulder.axes ?? Axes[collar];
  const { flexion, twist } = posture;
  const limit = (wrist.constraint ?? Range[end])?.flexion;
  const roll = (elbow.constraint ?? Range[lower])?.twist;
  if (!wristAxes || !elbowAxes || !collarAxes || !limit || !roll ||
      flexion < limit.min || flexion > limit.max || twist < roll.min || twist > roll.max) return;
  const brace = Joint.prepareJointToQuaternionOnBasis(wristAxes, Rest[end])({
    flexion,
    abduction: 0,
    twist: 0,
  });
  const elbowAxis = Q.rotateVector(
    elbow.rest.rotation,
    V.scale(elbowAxes.flexion, Rest[lower]?.flexion?.sign ?? 1),
  );
  const turnFor = Joint.prepareJointToQuaternionOnBasis(elbowAxes, Rest[lower]);
  const palm = Q.multiply(wrist.rest.rotation, brace);
  const hand = V.add(wrist.rest.translation, Q.rotateVector(palm, point));
  const turn = turnFor({ flexion: 0, abduction: 0, twist });
  const forearm = Q.multiply(elbow.rest.rotation, turn);
  const rotation = Q.multiply(forearm, palm);
  const ik = prepareLimbIK(
    elbow.rest.translation,
    Q.rotateVector(forearm, hand),
    {
      axis: elbowAxis,
      branch: 1,
      minimum: -Math.PI,
      maximum: Math.PI,
    },
  );
  if (!ik.success) return;
  const chain = ik;
  // At the reach boundary, protract the clavicle so impact and follow-through
  // stay within the two-link span. The shoulder traces a circle intersecting
  // the sphere around the target contact (IK-Geo a3a1675, sp_3).
  let hitAdvance = 0;
  let finishAdvance = 0;
  const anchor = actor?.bones?.[Index[collar]], origin = actor?.bones?.[Index[upper]];
  const range = (shoulder.constraint ?? Range[collar])?.flexion;
  if (actor && anchor && origin && range && !actor.motion?.pose.joints.some((
    j,
  ) => j.bone === collar &&
      (j.flexion || j.abduction || j.twist))) {
    const world = Rigid.preparePoint(actor.root);
    const from = world(origin.worldPosition);
    const centre = world(anchor.worldPosition);
    const offset = V.subtract(from, centre);
    const axis = Q.rotateVector(
      Q.multiply(actor.root.rotation, anchor.worldRotation),
      V.scale(collarAxes.flexion, Rest[collar]?.flexion?.sign ?? 1),
    );
    const solveCollar = (targetPos: Vector, targetRadius: number): number => {
      if (V.distance(from, targetPos) <= targetRadius) return 0;
      const to = V.subtract(targetPos, centre);
      const toLen = V.length(to);
      if (toLen <= 1e-6) return 0;
      const projection = (V.dot(offset, offset) + V.dot(to, to) -
        targetRadius * targetRadius) /
        (2 *
        toLen);
      const turns = Rotation.solveCirclePlane(
        V.normalize(to),
        offset,
        axis,
        projection,
      );
      const positive = turns.filter((t) => t > 0).map((t) => t / Q.DEG2RAD);
      return positive.length ? Math.min(range.max, ...positive) : range.max;
    };
    const safeReach = Math.max(0, chain.maximum - Film.FILM_REFINEMENT);
    hitAdvance = solveCollar(hit, safeReach);
    if (V.distance(from, finish) > chain.maximum) {
      const followRadius = hitAdvance > 0 ? safeReach : V.distance(from, hit);
      finishAdvance = Math.max(hitAdvance, solveCollar(finish, followRadius));
    } else finishAdvance = hitAdvance;
  }
  return function aim(
    owner: Reader.ISubject, target: Vector, pole: Vector, share: number, reachWeight = 1,
  ): ReturnType<IGoalTrack["at"]>["value"] {
    const base = owner.motion?.pose ??
      { skeleton: skeleton!.id, root: null, joints: [] };
    const collarFlex = hitAdvance * reachWeight +
      (finishAdvance -
      hitAdvance) * share;
    const pose = collarFlex
      ? {
          ...base,
          joints: [
            ...base.joints.filter((joint) => joint.bone !== collar),
            { bone: collar, flexion: collarFlex, abduction: 0, twist: 0 },
          ],
        }
      : undefined;
    const fitted = pose && { pose, bones: resolve!(pose) };
    const shoulder = (fitted ?? owner).bones?.[Index[upper]];
    if (!shoulder) return null;
    const from = Rigid.preparePoint(owner.root)(shoulder.worldPosition);
    const solved = chain.solve({
      point: V.subtract(target, from),
      pole: V.subtract(pole, from),
      weight: 1,
      twistRadians: 0,
    });
    if (!solved.success) return null;
    const attitude = Q.multiply(
      Q.multiply(solved.upper, solved.lower),
      rotation,
    );
    // Subtract the actual material offset from the requested position so
    // the final clinical fit still reports a miss outside the reach shell.
    return {
      point: V.subtract(target, Q.rotateVector(attitude, point)),
      rotation: attitude,
      bend: V.add(from, solved.middle),
      reach: "exact",
      fitted,
    };
  };
}
