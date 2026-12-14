import {
  AutoMovieCoreHumanoidJointAxes,
  AutoMovieCoreHumanoidRestFrame,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanCanonicalBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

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
      AutoMovieCoreVector3.add(
        bone.parent === null
          ? AutoMovieCoreVector3.create(0, 0, 0)
          : rest.get(bone.parent)!,
        bone.rest.translation,
      ),
    );
  const offsets: IAutoMovieVector3[] = body.joints.map(
    (joint: IAutoMovieHumanCanonicalBody.IJoint): IAutoMovieVector3 =>
      AutoMovieCoreVector3.subtract(
        humanCanonicalBodyVector(joint.position),
        rest.get(joint.carrier)!,
      ),
  );
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieCoreKinematics.indexSkeletonTopology(body.skeleton);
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
  const resolvePose = AutoMovieCoreKinematics.prepareResolvePose(
    body.skeleton,
    AutoMovieCoreHumanoidJointAxes,
    AutoMovieCoreHumanoidRestFrame,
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
            ? AutoMovieCoreVector3.add(
                r.worldPosition,
                AutoMovieCoreQuaternion.rotateVector(r.worldRotation, offset),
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
