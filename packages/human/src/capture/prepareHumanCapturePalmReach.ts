import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandFrame,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";
import * as THREE from "three";

import { humanHandJointsFrameOf } from "../internal/hand/hand-joints/humanHandJointsFrameOf";

/**
 * Place the right palm on the subject's cheek or opposite chest. As in
 * ozz-animation's UpdateAnklesTarget and ApplyLegTwoBoneIK, measure a surface,
 * subtract the rotated contact offset and fit the chain with a bend pole.
 * The engine owns the bounded swivel fit (Tolani, Goswami and Badler 2000).
 * https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/samples/foot_ik/sample_foot_ik.cc#L192-L337
 *
 * The cheek is lateral to the midpoint between the jaw pivot and the eye.
 * The chest target lies anterior to the opposite clavicle. The fingers point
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
  const wrist: THREE.Vector3 = origin("rightHand");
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
  const palm: THREE.Vector3 = surface(
    prepared,
    wrist.clone().lerp(new THREE.Vector3(...knuckles[2]!), 0.5),
    palmar,
    "palm",
  ).sub(wrist);
  const inverse: THREE.Matrix4 = basis(along, palmar).transpose();
  const rest: THREE.Quaternion = new THREE.Quaternion().copy(
    bone("rightHand").worldRotation,
  );
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(prepared.skeleton);
  const shoulder: THREE.Vector3 = origin("rightUpperArm");
  const length: number = shoulder.distanceTo(origin("rightLowerArm"));
  const local: THREE.Quaternion = rest.clone().invert();
  // The two-bone solve targets the wrist. A constrained rotation can leave
  // the pad off its goal. Fit that material offset with the engine's bounded
  // pad solver, using the arm chain without phalangeal coupling.
  const fit: ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitToTarget> =
    AutoMovieEngineKinematics.prepareFitDigitToTarget({
      skeleton: prepared.skeleton,
      jointAxes: prepared.jointAxes,
      restFrames: prepared.restFrames,
      topology,
      bones: ["rightUpperArm", "rightLowerArm", "rightHand"],
      effector: {
        bone: "rightHand",
        point: palm.clone().applyQuaternion(local),
        normal: palmar.clone().applyQuaternion(local),
      },
    });
  return (region: "cheek" | "chest"): IAutoMovieJointPose[] => {
    const face: boolean = region === "cheek";
    const landmark: THREE.Vector3 = face
      ? origin("jaw").lerp(origin("rightEye"), 0.5)
      : origin("leftShoulder");
    const normal: THREE.Vector3 = face
      ? new THREE.Vector3(0, 0, 1)
      : new THREE.Vector3(1, 0, 0);
    const target: THREE.Vector3 = surface(prepared, landmark, normal, region);
    const direction: THREE.Vector3 = face
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(0, 0, -1);
    const rotation: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(
      basis(direction, normal.negate()).multiply(inverse),
    );
    const goal: THREE.Vector3 = target.clone().sub(palm.clone().applyQuaternion(rotation));
    const bend: THREE.Vector3 = shoulder.clone().addScaledVector(
      face ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(1, 0, 0),
      length,
    );
    const seed: IAutoMoviePose = AutoMovieEngineMotionKinematics.prepareFitChainToTarget({
      skeleton: prepared.skeleton,
      jointAxes: prepared.jointAxes,
      restFrames: prepared.restFrames,
      topology,
      chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
      pose: { skeleton: prepared.skeleton.id, root: null, joints: [] },
      bend,
      effectorRotation: rotation.multiply(rest),
    })(goal);
    return fit(seed, target, normal).joints;
  };
}

function basis(along: THREE.Vector3, normal: THREE.Vector3): THREE.Matrix4 {
  return new THREE.Matrix4().makeBasis(
    along,
    normal,
    new THREE.Vector3().crossVectors(along, normal),
  );
}

/** First skin exit from the palm centre, or outer skin beyond facial cavities. */
function surface(
  prepared: IAutoMovieHumanPreparedSkin,
  point: THREE.Vector3,
  direction: THREE.Vector3,
  region: "palm" | "cheek" | "chest",
): THREE.Vector3 {
  const { indices, positions } = prepared.bodyMesh;
  if (indices === null) throw new Error("A palm reach needs indexed skin.");
  const ray: THREE.Ray = new THREE.Ray(point, direction);
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  const hit: THREE.Vector3 = new THREE.Vector3();
  let distance: number | undefined;
  for (let f: number = 0; f < indices.length; f += 3) {
    a.fromArray(positions, indices[f]! * 3);
    b.fromArray(positions, indices[f + 1]! * 3);
    c.fromArray(positions, indices[f + 2]! * 3);
    if (ray.intersectTriangle(a, b, c, false, hit) === null) continue;
    const span: number = hit.distanceTo(point);
    if (distance === undefined || (region === "palm" ? span < distance : span > distance))
      distance = span;
  }
  if (distance === undefined) throw new Error(`No skin at the ${region} landmark.`);
  return ray.at(distance, hit);
}
