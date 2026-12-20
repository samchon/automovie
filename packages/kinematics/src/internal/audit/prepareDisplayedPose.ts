import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/** Read joint angles from displayed parent-child rotations on the rig's clinical basis. */
export function prepareDisplayedPose(skeleton: IAutoMovieSkeleton) {
  const names = new Set(skeleton.bones.map((item) => item.bone));
  if (!names.size || names.size !== skeleton.bones.length) return null;
  const rows = skeleton.bones.map((item) => {
    const { bone, parent } = item;
    const constraint = Rom.readJointRomConstraint(bone, item.constraint);
    // A world-space track does not separate a root joint from its placement.
    if (parent === null ? constraint !== null : !names.has(parent)) return null;
    const angles = parent !== null && (constraint || bone === "leftFoot" || bone === "rightFoot")
      ? K.prepareDecomposeJointRotation(item.axes ?? AutoMovieGeometryHumanoidJointAxes[bone],
        AutoMovieHumanoidRestFrame[bone], { bone, constraint })
      : undefined;
    return { bone, parent, angles, undo: Q.inverse(item.rest.rotation) };
  }).filter((row) => row !== null);
  if (rows.length !== names.size) return null;
  return {
    names,
    project(owner: Reader.ISubject, world: ReadonlyMap<string, Frame>): Reader.ISubject {
      const joints: IAutoMovieJointPose[] = [];
      // The live placement is only a coordinate basis for the reader's
      // attachment lookups. It contributes no joint rotations to the scan.
      const relative = Rigid.prepareRelative(owner.root);
      const bones = rows.map(({ bone, parent, angles, undo }) => {
        const frame = world.get(bone)!;
        const local = relative(frame);
        const localRotation = parent === null ? local.rotation :
          Q.multiply(Q.inverse(world.get(parent)!.rotation), frame.rotation);
        if (angles) joints.push({ bone, ...angles(Q.multiply(undo, localRotation)) });
        return { bone, localRotation, worldPosition: local.position, worldRotation: local.rotation };
      });
      return {
        ...owner, frames: [], limbs: [], clinical: null, polygon: null,
        velocity: null, angularVelocity: null, bones: K.indexResolvedBones(bones),
        motion: { pose: { skeleton: skeleton.id, root: null, joints }, expression: null },
      };
    },
  };
}
