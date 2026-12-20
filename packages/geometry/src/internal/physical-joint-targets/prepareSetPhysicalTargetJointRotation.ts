import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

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
  targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
  relative: IAutoMovieRigidTransform["rotation"],
) => Record<string, IAutoMovieRigidTransform> {
  return (
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>,
    relative: IAutoMovieRigidTransform["rotation"],
  ): Record<string, IAutoMovieRigidTransform> => {
  /*
   * Apply one admitted parent-joint-relative rotation to its declared descendant
   * tree, preserving every rigid anchor. Motor targets are mutable working
   * copies, never solved bodies.
   */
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
    const turned: Record<string, IAutoMovieRigidTransform> = { ...targets };
    for (const bone of descendants) {
      const pose: IAutoMovieRigidTransform = targets[bone]!;
      turned[bone] = {
      ...pose,
      position: add(
        pivot,
        rotateVector(rotation, subtract(pose.position, pivot)),
      ),
      // Incremental fits compose onto accepted poses instead of rebuilding
      // from one seed, so renormalize to keep roundoff from accumulating.
      rotation: normalize(
        multiply(rotation, pose.rotation),
      ),
    };
    }
    return turned;
  };
}
