import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryMeshRayQueryOperations as Ray,
  AutoMovieGeometryRomTolerance,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieClampPose,
  IAutoMovieFitDigitDescent,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";
import * as THREE from "three";

import { readHumanSelfContactRegions } from "../../internal/self-contact/readHumanSelfContactRegions";
import { HUMAN_MOUTH_LINING_OWNERS } from "../../internal/skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import { viewPreparedMesh } from "../../internal/skin-rig/archive/viewPreparedMesh";
import { captureJointPose } from "./captureJointPose";

/**
 * Open the digits against the palm plane, then turn the palm about its
 * upright axis and move the target laterally to first contact. The arm
 * solver consumes the updated rotation and target. The triangle survey
 * still checks the resulting placement after the arm meets its limits.
 *
 * @returns The digits, and `settle` for a palm that the arm turned otherwise:
 *   it opens the digits against the head's side again and moves the palm's
 *   place laterally to first contact.
 */
export function fitHumanCaptureCheek(
  prepared: IAutoMovieHumanPreparedSkin,
  topology: IAutoMovieSkeletonTopology,
  clamp: IAutoMovieClampPose.IJoints,
  palm: THREE.Vector3,
  palmar: THREE.Vector3,
  rotation: THREE.Quaternion,
  target: THREE.Vector3,
): {
  digits: () => IAutoMovieJointPose[];
  settle: (rotation: THREE.Quaternion, target: THREE.Vector3) => void;
} {
  const { skeleton, jointAxes, restFrames, bodyMesh } = prepared;
  const bases: AutoMovieHumanoidBone[] = [
    "rightThumbMetacarpal",
    "rightIndexProximal",
    "rightMiddleProximal",
    "rightRingProximal",
    "rightLittleProximal",
  ];
  const resolve: ReturnType<typeof AutoMovieGeometryKinematicsOperations.prepareResolvePose> =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      skeleton,
      jointAxes,
      restFrames,
      topology,
    );
  function joints(values: readonly number[]): IAutoMovieJointPose[] {
    return bases.map(
      (bone: AutoMovieHumanoidBone, i: number): IAutoMovieJointPose =>
        captureJointPose(bone, values[i]!, i === 0 ? values[5]! : null),
    );
  }
  const start: number[] = bases.map((bone: AutoMovieHumanoidBone): number =>
    restFrames[bone]?.flexion?.neutral ?? 0,
  );
  start.push(restFrames.rightThumbMetacarpal?.abduction?.neutral ?? 0);
  /** Open the digits out of the plane through the palm. */
  const open = (plane: THREE.Vector3): IAutoMovieJointPose[] =>
    joints(AutoMovieGeometryKinematicsOperations.prepareFitDigitDescent(start.length, {
      step: AutoMovieGeometryRomTolerance,
      project: (values: readonly number[]): number[] => {
        const bounded: IAutoMovieJointPose[] = joints(values).map(clamp);
        return [
          ...bounded.map((joint: IAutoMovieJointPose, i: number): number =>
            Math.min(start[i]!, joint.flexion!),
          ),
          bounded[0]!.abduction!,
        ];
      },
      read: (values: readonly number[]): IAutoMovieFitDigitDescent.IReading => {
        const primary: number[] = [];
        for (
          const bone of
          resolve({ skeleton: skeleton.id, root: null, joints: joints(values) })
        )
          if (/^right(Thumb|Index|Middle|Ring|Little)Distal$/.test(bone.bone))
            primary.push(Math.max(0, new THREE.Vector3().copy(bone.worldPosition)
              .sub(palm).dot(plane)));
        return { primary, secondary: [] };
      },
      tolerance: (): number => 0,
    })(start));
  let digits: IAutoMovieJointPose[] = open(palmar);
  const { skin, indices, positions } = viewPreparedMesh(bodyMesh);
  const unmeasured = { digits: () => digits, settle: (): void => {} };
  if (skin === null || indices === null) return unmeasured;
  const { regions, vertexRegions } = readHumanSelfContactRegions({
    skin,
    helpers: skeleton.helpers ?? [],
    owners: prepared.owners,
    coordinates: prepared.coordinates,
    lining: HUMAN_MOUTH_LINING_OWNERS,
    parts: [],
  });
  const hand: number[] = [];
  const head: number[] = [];
  // Only the palm and thenar side support the reach. A projecting finger
  // must not displace the palm or determine the wrist's orientation.
  const onHand: boolean[] = regions.map((name: string): boolean =>
    name === "rightHand" || name.startsWith("rightThumb"),
  );
  const onHead: boolean[] = regions.map((name: string): boolean =>
    name === "head" || name === "jaw",
  );
  let outside: number = 0;
  for (let v: number = 0; v < vertexRegions.length; ++v) {
    if (onHand[vertexRegions[v]!]) hand.push(v);
    if (onHead[vertexRegions[v]!])
      outside = Math.max(outside, positions[3 * v + 2]!);
  }
  for (let i: number = 0; i < indices.length; i += 3)
    if (onHead[vertexRegions[indices[i]!]!])
      head.push(indices[i]!, indices[i + 1]!, indices[i + 2]!);
  if (!head.length || !hand.length) return unmeasured;
  const rays: ReturnType<typeof Ray.createMeshRayCaster> =
    Ray.createMeshRayCaster({
      positions,
      indices: head,
      normals: null,
      uvs: null,
      skin: null,
    });
  const stride: number = skin.influences ?? 4;
  const weights: Float32Array = new Float32Array(hand.length * stride);
  const boneIndices: Uint16Array = new Uint16Array(weights.length);
  const points: number[] = [];
  for (const [i, v] of hand.entries()) {
    points.push(
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    );
    for (let k: number = 0; k < stride; ++k) {
      weights[i * stride + k] = skin.weights[v * stride + k]!;
      boneIndices[i * stride + k] = skin.boneIndices[v * stride + k]!;
    }
  }
  const opened: Float64Array = new Float64Array(points.length);
  const place: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinMeshInto> = AutoMovieGeometrySkinning.prepareSkinMeshInto(
    {
      positions: points, indices: null, normals: null, uvs: null,
      skin: { ...skin, weights, boneIndices },
    },
    prepared.restBones,
    skeleton.helpers,
  );
  function follow(): void {
    place(resolve({ skeleton: skeleton.id, root: null, joints: digits }), opened);
  }
  const point: THREE.Vector3 = new THREE.Vector3();
  const back: THREE.Vector3 = new THREE.Vector3();
  const front: THREE.Vector3 = new THREE.Vector3();
  const inward: number[] = [0, 0, -1];
  function gap(rotation: THREE.Quaternion, target: THREE.Vector3, turn: boolean): number {
    let rear: number = Infinity;
    let forward: number = Infinity;
    let thumb: boolean = false;
    for (const [i, v] of hand.entries()) {
      point.fromArray(opened, 3 * i).sub(palm).applyQuaternion(rotation).add(
        target,
      );
      const travel: number | null = rays.nearest(
        [point.x, point.y, outside],
        inward,
        outside,
      );
      if (travel === null) continue;
      const distance: number = point.z - (outside - travel);
      if (point.x < target.x) {
        if (distance < rear) {
          rear = distance;
          back.copy(point);
          thumb = regions[vertexRegions[v]!]!.startsWith("rightThumb");
        }
      } else if (distance < forward) {
        forward = distance;
        front.copy(point);
      }
    }
    // Match the chord between the two deepest hand vertices to the chord
    // between their cheek projections. Turning about +Y keeps the wrist to
    // middle-knuckle axis upright. Remeasure because both supports can move.
    if (turn && thumb && rear < forward && Number.isFinite(forward)) {
      const dx: number = front.x - back.x;
      const dz: number = front.z - back.z;
      const yaw: number = Math.atan2(dz, dx) -
        Math.atan2(dz + rear - forward, dx);
      rotation.premultiply(new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0), yaw,
      ));
      return gap(rotation, target, false);
    }
    return Math.min(rear, forward);
  }
  // Aim halfway into the survey's contact band, leaving equal clearance
  // for vertex sampling and separation before contact is lost.
  function settle(rotation: THREE.Quaternion, target: THREE.Vector3, turn: boolean): void {
    const clearance: number = gap(rotation, target, turn);
    if (Number.isFinite(clearance))
      target.z += Tolerance.FILM_REFINEMENT / 2 - clearance;
  }
  follow();
  settle(rotation, target, true);
  return {
    digits: () => digits,
    settle: (turned, at): void => {
      digits = open(
        new THREE.Vector3(0, 0, -1).applyQuaternion(turned.clone().invert()),
      );
      follow();
      settle(turned, at, false);
    },
  };
}
