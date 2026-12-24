import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../../rom/AutoMovieHumanoidRestFrame";
import { humanCanonicalBodyVector } from "./humanCanonicalBodyVector";

/**
 * Place a body's joints under poses. The rig's rest origins and each joint's
 * offset from its carrier's are the same for every pose, so they are computed
 * once; a pose resolves the rig and carries each offset with its bone.
 */
export function humanCanonicalBodyPlacer(
  body: IAutoMovieHumanCanonicalBody.IBody,
): (pose: IAutoMoviePose) => IAutoMovieHumanCanonicalBody.IPlacement[] {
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
  const offsets: IAutoMovieVector3[] = body.joints.map(
    (joint: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.subtract(
        humanCanonicalBodyVector(joint.position),
        rest.get(joint.carrier)!,
      ),
  );
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieGeometryKinematicsOperations.indexSkeletonTopology(body.skeleton);
  const joints = body.joints.map(
    (joint: IAutoMovieHumanCanonicalBody.IJoint, index: number) => {
      const offset: IAutoMovieVector3 = offsets[index]!;
      return {
        bone: joint.bone,
        carrier: topology.reachableBones.indexOf(joint.carrier),
        offset,
        hasOffset: offset.x !== 0 || offset.y !== 0 || offset.z !== 0,
      };
    },
  );
  const resolvePose = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    body.skeleton,
    AutoMovieGeometryHumanoidJointAxes,
    AutoMovieHumanoidRestFrame,
    topology,
  );
  return (pose: IAutoMoviePose): IAutoMovieHumanCanonicalBody.IPlacement[] => {
    const resolved: IAutoMovieResolvedBone[] = resolvePose(pose);
    return joints.map(
      ({
        bone,
        carrier,
        offset,
        hasOffset,
      }): IAutoMovieHumanCanonicalBody.IPlacement => {
        const r: IAutoMovieResolvedBone = resolved[carrier]!;
        return {
          bone,
          position: hasOffset
            ? AutoMovieGeometryVector3.add(
                r.worldPosition,
                AutoMovieGeometryQuaternion.rotateVector(r.worldRotation, offset),
              )
            : {
                x: r.worldPosition.x,
                y: r.worldPosition.y,
                z: r.worldPosition.z,
              },
          rotation: r.worldRotation,
        };
      },
    );
  };
}
