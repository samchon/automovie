import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometryRomTolerance,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieVector3Tuple,
  IAutoMovieClampPose,
  IAutoMovieFitDigitDescent,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";
import * as THREE from "three";

import { humanHandJointsFrameOf } from "../../internal/hand/hand-joints/humanHandJointsFrameOf";
import { captureJointPose } from "./captureJointPose";
import { fitHumanCaptureCheek } from "./fitHumanCaptureCheek";
import { humanCaptureSkinIntersection } from "./humanCaptureSkinIntersection";

/**
 * Place the right palm on the subject's cheek or opposite chest. As in
 * ozz-animation's UpdateAnklesTarget and ApplyLegTwoBoneIK, measure a surface,
 * subtract the rotated contact offset and fit the chain with a bend pole.
 * The engine owns the bounded swivel fit (Tolani, Goswami and Badler 2000)
 * and the range-constrained least-squares descent. Fit a set of markers
 * attached to the hand as in OpenSim's InverseKinematicsSolver. The wrist
 * and two outer knuckles determine roll about the palm normal, which a
 * single contact point and normal cannot constrain.
 * https://github.com/opensim-org/opensim-core/blob/7e60ab548bd77562a78d1fdac1447a7bec64c17f/OpenSim/Simulation/InverseKinematicsSolver.cpp#L409-L449
 * https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/samples/foot_ik/sample_foot_ik.cc#L192-L337
 *
 * The wrist and the line to the middle knuckle come first, and the turn about
 * that line serves them as the secondary task of the descent (Chiaverini
 * 1997), from the closest fit of all markers. Where the arm's range ends
 * before the turn does, the palm turns less and the fingers still point up.
 * On the cheek the digits then open against the face and the skin comes to
 * contact again as the palm really turned, since a palm turned less would press
 * its thumb side in.
 *
 * The cheek is lateral to the midpoint between the jaw pivot and the eye.
 * The chest target lies anterior to the opposite midclavicle. Its medial
 * joint alone sits beside the sternum and misses the opposite side. The fingers point
 * up on the face and across the chest. The elbow bends down for a vertical
 * hand and forward for a horizontal reach. A missed goal remains visible as
 * an absent contact in the triangle survey.
 */
export function prepareHumanCapturePalmReach(
  prepared: IAutoMovieHumanPreparedSkin,
): (region: "cheek" | "chest") => IAutoMovieJointPose[] {
  function bone(name: AutoMovieHumanoidBone): IAutoMovieResolvedBone {
    const resolved: IAutoMovieResolvedBone | undefined = prepared.restBones.find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === name,
    );
    if (resolved === undefined)
      throw new Error(`Cannot place the palm without ${name}.`);
    return resolved;
  }
  function origin(name: AutoMovieHumanoidBone): THREE.Vector3 {
    const { x, y, z } = bone(name).worldPosition;
    return new THREE.Vector3(x, y, z);
  }
  function tuple(point: THREE.Vector3): AutoMovieVector3Tuple {
    return [point.x, point.y, point.z];
  }
  function basis(along: THREE.Vector3, normal: THREE.Vector3): THREE.Matrix4 {
    return new THREE.Matrix4().makeBasis(
      along,
      normal,
      new THREE.Vector3().crossVectors(along, normal),
    );
  }
  const handBone: IAutoMovieResolvedBone = bone("rightHand");
  const wrist: THREE.Vector3 = new THREE.Vector3().copy(handBone.worldPosition);
  const knuckles: AutoMovieVector3Tuple[] = ([
    "rightThumbProximal",
    "rightIndexProximal",
    "rightMiddleProximal",
    "rightRingProximal",
    "rightLittleProximal",
  ] as const).map((name: AutoMovieHumanoidBone): AutoMovieVector3Tuple =>
    tuple(origin(name)),
  );
  const hand: IAutoMovieHumanHandFrame = humanHandJointsFrameOf(
    tuple(wrist),
    knuckles,
  );
  const palmar: THREE.Vector3 = new THREE.Vector3(...hand.palmar);
  const along: THREE.Vector3 = new THREE.Vector3(...hand.along);
  const palm: THREE.Vector3 = humanCaptureSkinIntersection(
    prepared,
    wrist.clone().lerp(new THREE.Vector3(...knuckles[2]!), 0.5),
    palmar,
    "palm",
  ).sub(wrist);
  const inverse: THREE.Matrix4 = basis(along, palmar).transpose();
  const rest: THREE.Quaternion = new THREE.Quaternion().copy(
    handBone.worldRotation,
  );
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieGeometryKinematicsOperations.indexSkeletonTopology(prepared.skeleton);
  const shoulder: THREE.Vector3 = origin("rightUpperArm");
  const length: number = shoulder.distanceTo(origin("rightLowerArm"));
  const local: THREE.Quaternion = rest.clone().invert();
  const markers: THREE.Vector3[] = [
    new THREE.Vector3(),
    new THREE.Vector3(...knuckles[2]!).sub(wrist).applyQuaternion(local),
    new THREE.Vector3(...knuckles[1]!).sub(wrist).applyQuaternion(local),
    new THREE.Vector3(...knuckles[4]!).sub(wrist).applyQuaternion(local),
    palm.clone().applyQuaternion(local),
  ];
  const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      prepared.skeleton,
      prepared.jointAxes,
      prepared.restFrames,
      topology,
      ["rightLowerArm", "rightHand"],
    );
  const clamp: IAutoMovieClampPose.IJoints =
    Rig.prepareClampJointToSkeleton(
      prepared.skeleton,
      prepared.jointAxes,
    );
  const chain: AutoMovieHumanoidBone[] = [
    "rightShoulder",
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
  ];
  function joints(x: readonly number[]): IAutoMovieJointPose[] {
    return chain.map(
      (name: AutoMovieHumanoidBone, i: number): IAutoMovieJointPose =>
        captureJointPose(name, x[3 * i]!, x[3 * i + 1]!, x[3 * i + 2]!),
    );
  }
  function angles(joint: IAutoMovieJointPose): number[] {
    return [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0];
  }
  return (region: "cheek" | "chest"): IAutoMovieJointPose[] => {
    const face: boolean = region === "cheek";
    const landmark: THREE.Vector3 = face
      ? origin("jaw").lerp(origin("rightEye"), 0.5)
      : origin("leftShoulder").lerp(origin("leftUpperArm"), 0.5);
    const normal: THREE.Vector3 = face
      ? new THREE.Vector3(0, 0, 1)
      : new THREE.Vector3(1, 0, 0);
    const target: THREE.Vector3 = humanCaptureSkinIntersection(
      prepared,
      landmark,
      normal,
      region,
    );
    const direction: THREE.Vector3 = face
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(0, 0, -1);
    const rotation: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(
      basis(direction, normal.negate()).multiply(inverse),
    );
    const cheek: ReturnType<typeof fitHumanCaptureCheek> | null = face
      ? fitHumanCaptureCheek(
          prepared,
          topology,
          clamp,
          wrist.clone().add(palm),
          palmar,
          rotation,
          target,
        )
      : null;
    const goal: THREE.Vector3 = target.clone().sub(
      palm.clone().applyQuaternion(rotation),
    );
    const bend: THREE.Vector3 = shoulder.clone().addScaledVector(
      face ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(1, 0, 0),
      length,
    );
    const orientation: THREE.Quaternion = rotation.multiply(rest);
    const seed: IAutoMoviePose = Rig.prepareFitChainToTarget({
      skeleton: prepared.skeleton,
      jointAxes: prepared.jointAxes,
      restFrames: prepared.restFrames,
      topology,
      chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
      pose: { skeleton: prepared.skeleton.id, root: null, joints: [] },
      bend,
      effectorRotation: orientation,
    })(goal);
    const goals: THREE.Vector3[] = markers.map(
      (point: THREE.Vector3): THREE.Vector3 =>
        point.clone().applyQuaternion(orientation).add(goal),
    );
    const start: number[] = chain.flatMap(
      (name: AutoMovieHumanoidBone): number[] => {
        const joint: IAutoMovieJointPose | undefined = seed.joints.find(
          (record: IAutoMovieJointPose): boolean => record.bone === name,
        );
        return joint === undefined ? [0, 0, 0] : angles(joint);
      },
    );
    const descend = (upright: boolean): ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareFitDigitDescent> =>
      AutoMovieGeometryKinematicsOperations.prepareFitDigitDescent(start.length, {
        step: AutoMovieGeometryRomTolerance,
        project: (x: readonly number[]): number[] => joints(x).map(clamp).flatMap(angles),
        read: (x: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
          const resolved: IAutoMovieResolvedBone[] = resolve({
            skeleton: prepared.skeleton.id,
            root: null,
            joints: joints(x),
          });
          const placed: IAutoMovieResolvedBone = resolved[1]!;
          const offsets: number[] = markers.flatMap(
            (point: THREE.Vector3, i: number): number[] => point.clone()
              .applyQuaternion(placed.worldRotation)
              .add(placed.worldPosition)
              .sub(goals[i]!).toArray(),
          );
          return {
            primary: upright ? offsets.slice(0, 6) : offsets,
            // Keep the right elbow lateral to the shoulder in the body's
            // +Z right frame. A hand pose alone leaves elbow swivel free,
            // even through the rib cage. Use a one-sided position bound
            // as in Drake's PositionConstraint, expressed here in metres.
            // https://github.com/RobotLocomotion/drake/blob/b7e435642eec13fdfa17b15b1c892ede74df4c6b/multibody/inverse_kinematics/position_constraint.cc
            inequalities: [shoulder.z - resolved[0]!.worldPosition.z],
            secondary: upright ? offsets.slice(6) : [],
          };
        },
        tolerance: (): number => 0,
      });
    const fit = (from: readonly number[]): number[] =>
      descend(true)(descend(false)(from));
    let reached: number[] = fit(start);
    if (cheek === null) return joints(reached);
    for (let round: number = 0; round < 8; ++round) {
      const placed: IAutoMovieResolvedBone = resolve({
        skeleton: prepared.skeleton.id,
        root: null,
        joints: joints(reached),
      })[1]!;
      const turned: THREE.Quaternion = new THREE.Quaternion().copy(placed.worldRotation);
      const contact: THREE.Vector3 = palm.clone().applyQuaternion(local)
        .applyQuaternion(turned).add(placed.worldPosition);
      const shift: THREE.Vector3 = contact.clone().negate();
      cheek.settle(turned.multiply(local), contact);
      shift.add(contact);
      if (shift.length() < Tolerance.FILM_REFINEMENT / 8) break;
      for (const point of goals) point.add(shift);
      reached = fit(reached);
    }
    return [...joints(reached), ...cheek.digits()];
  };
}
