import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

const inverseQuaternion = AutoMovieGeometryQuaternion.inverse;
const multiply = AutoMovieGeometryQuaternion.multiply;
const normalize = AutoMovieGeometryQuaternion.normalize;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const add = AutoMovieGeometryVector3.add;
const subtract = AutoMovieGeometryVector3.subtract;

export function prepareSetPhysicalTargetJointRotation(
  joint: IAutoMoviePhysicalJoint,
  descendants: readonly string[],
): (
  targets: Record<string, IAutoMovieRigidTransform>,
  relative: IAutoMovieRigidTransform["rotation"],
) => void {
  return (
    targets: Record<string, IAutoMovieRigidTransform>,
    relative: IAutoMovieRigidTransform["rotation"],
  ): void => {
    // Only replace poses in the candidate record. Other candidates may still
    // reference every pose and transform it received from the accepted state.
    const parent: IAutoMovieRigidTransform = targets[joint.parent]!;
    const child: IAutoMovieRigidTransform = targets[joint.child]!;
    const frame: IAutoMovieRigidTransform["rotation"] = multiply(
      parent.rotation,
      joint.parentFrame.rotation,
    );
    const inverse = inverseQuaternion(frame);
    const current: IAutoMovieRigidTransform["rotation"] = multiply(
      inverse,
      multiply(child.rotation, joint.childFrame.rotation),
    );
    const rotation: IAutoMovieRigidTransform["rotation"] = multiply(
      multiply(multiply(frame, relative), inverseQuaternion(current)),
      inverse,
    );
    const pivot: IAutoMovieRigidTransform["position"] = add(
      parent.position,
      rotateVector(parent.rotation, joint.parentFrame.position),
    );
    for (const bone of descendants) {
      const pose: IAutoMovieRigidTransform = targets[bone]!;
      targets[bone] = {
        position: add(pivot, rotateVector(rotation, subtract(pose.position, pivot))),
        // Incremental fits compose onto accepted poses. Keep the rotation unit length.
        rotation: normalize(multiply(rotation, pose.rotation)),
      };
    }
  };
}
