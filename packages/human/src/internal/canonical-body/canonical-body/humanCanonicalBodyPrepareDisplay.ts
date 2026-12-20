import {
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "../../../rom/AutoMovieHumanoidRestFrame";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanBonePlacement,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieModelProducts,
  IAutoMovieResolvedBones,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCanonicalBodyFlip } from "./humanCanonicalBodyFlip";
import { humanCanonicalBodyVector } from "./humanCanonicalBodyVector";

/**
 * Prepare one body's repeated placements in Human's registered frame.
 *
 * Pre-indexes carrier indices and local joint offsets once into flat arrays
 * (following `ozz-animation`'s flat pre-indexed joint traversal,
 * `ozz-animation/src/animation/runtime/local_to_model_job.cc`, MIT) and fuses
 * carrier offset rotation with reflection into Human's display frame without
 * intermediate `IPlacement`, `Vector3` or `Quaternion` allocations per bone.
 */
export function humanCanonicalBodyPrepareDisplay(
  body: IAutoMovieHumanCanonicalBody.IBody,
): IAutoMovieHumanCanonicalBody.IDisplay {
  const bones: IAutoMovieHumanBindBone[] = body.joints.map(
    (j: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieHumanBindBone => ({
      bone: j.bone,
      parent: j.parent,
      position: humanCanonicalBodyFlip(j.position),
      tip: j.tip === null ? null : humanCanonicalBodyFlip(j.tip),
      radius: j.radius,
      ...(j.section === undefined ? {} : { section: j.section }),
      ...(j.wristRadius === undefined ? {} : { wristRadius: j.wristRadius }),
      ...(j.heel === undefined ? {} : { heel: humanCanonicalBodyFlip(j.heel) }),
      ...(j.heelMiddle === undefined ? {} : { heelMiddle: humanCanonicalBodyFlip(j.heelMiddle) }),
      ...(j.heelBreadth === undefined ? {} : { heelBreadth: j.heelBreadth }),
      ...(j.ballMiddle === undefined ? {} : { ballMiddle: humanCanonicalBodyFlip(j.ballMiddle) }),
      ...(j.ballBreadth === undefined ? {} : { ballBreadth: j.ballBreadth }),
    }),
  );
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieGeometryKinematicsOperations.indexSkeletonTopology(body.skeleton);
  const resolvePose: (pose: IAutoMoviePose) => IAutoMovieResolvedBone[] =
    AutoMovieGeometryKinematicsOperations.prepareResolvePose(
      body.skeleton,
      AutoMovieGeometryHumanoidJointAxes,
      AutoMovieHumanoidRestFrame,
      topology,
    );
  const display = prepareHumanDisplay(body, bones, (name) => topology.reachableBones.indexOf(name));
  return { bones, posed: (pose) => display.posed(resolvePose(pose)) };
}

/** Carry the measured joint offsets with frames already resolved by the motion compiler. */
export function prepareHumanDisplay(
  body: IAutoMovieModelProducts.IHumanoid,
  bones: readonly IAutoMovieHumanBindBone[],
  index: (bone: AutoMovieHumanoidBone) => number,
): { posed(resolved: IAutoMovieResolvedBones): IAutoMovieHumanBonePlacement[] } {
  const rest: Map<AutoMovieHumanoidBone, IAutoMovieVector3> = new Map();
  for (const bone of body.skeleton.bones)
    rest.set(
      bone.bone,
      AutoMovieGeometryVector3.add(
        bone.parent === null
          ? AutoMovieGeometryVector3.create(0, 0, 0)
          : rest.get(bone.parent)!,
        bone.rest.translation,
      ),
    );
  const byName = new Map(body.joints.map((joint) => [joint.bone, joint]));
  const count: number = bones.length;
  const carriers: AutoMovieHumanoidBone[] = [];
  const jointNames: string[] = new Array<string>(count);
  const carrierIndices: Int32Array = new Int32Array(count);
  const offsets: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(count);
  const hasOffset: Uint8Array = new Uint8Array(count);
  for (let i: number = 0; i < count; ++i) {
    const joint = byName.get(bones[i]!.bone);
    if (!joint) throw new Error(`Missing polygon joint ${bones[i]!.bone}.`);
    carriers.push(joint.carrier);
    jointNames[i] = joint.bone;
    carrierIndices[i] = index(joint.carrier);
    const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      humanCanonicalBodyVector(joint.position),
      rest.get(joint.carrier)!,
    );
    offsets[i] = offset;
    hasOffset[i] =
      offset.x !== 0 || offset.y !== 0 || offset.z !== 0 ? 1 : 0;
  }
  return {
    posed: (resolved: IAutoMovieResolvedBones): IAutoMovieHumanBonePlacement[] => {
      const out: IAutoMovieHumanBonePlacement[] =
        new Array<IAutoMovieHumanBonePlacement>(count);
      for (let i: number = 0; i < count; ++i) {
        const r = resolved[carrierIndices[i]!];
        if (!r || r.bone !== carriers[i]) throw new Error(`Missing resolved carrier for ${jointNames[i]}.`);
        const wp: IAutoMovieVector3 = r.worldPosition;
        const wr: IAutoMovieQuaternion = r.worldRotation;
        let px: number = wp.x;
        let py: number = wp.y;
        let pz: number = wp.z;
        if (hasOffset[i] === 1) {
          const offset: IAutoMovieVector3 = offsets[i]!;
          const ox: number = offset.x;
          const oy: number = offset.y;
          const oz: number = offset.z;
          const tx: number = 2 * (wr.y * oz - wr.z * oy);
          const ty: number = 2 * (wr.z * ox - wr.x * oz);
          const tz: number = 2 * (wr.x * oy - wr.y * ox);
          const rx: number = ox + wr.w * tx + (wr.y * tz - wr.z * ty);
          const ry: number = oy + wr.w * ty + (wr.z * tx - wr.x * tz);
          const rz: number = oz + wr.w * tz + (wr.x * ty - wr.y * tx);
          if (
            Math.abs(rx) < Infinity &&
            Math.abs(ry) < Infinity &&
            Math.abs(rz) < Infinity
          ) {
            px += rx;
            py += ry;
            pz += rz;
          } else {
            const rotated: IAutoMovieVector3 =
              AutoMovieGeometryQuaternion.rotateVector(wr, offset);
            px += rotated.x;
            py += rotated.y;
            pz += rotated.z;
          }
        }
        out[i] = {
          bone: jointNames[i]!,
          position: { x: pz, y: py, z: px },
          rotation: { x: -wr.z, y: -wr.y, z: -wr.x, w: wr.w },
        };
      }
      return out;
    },
  };
}
