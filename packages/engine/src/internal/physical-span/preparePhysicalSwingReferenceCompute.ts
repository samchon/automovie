import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieEnginePhysicalSwingReference } from "../../physics/AutoMovieEnginePhysicalSwingReference";
import {
  inverse,
  multiply,
  normalize,
  prepareSlerp,
  rotateVector,
} from "../rotation/quaternion";
import { add, subtract } from "../vectors/vector3";
import type { IPhysicalSwingReferenceComputeLink } from "./IPhysicalSwingReferenceComputeLink";
import { preparePhysicalJointRelativeRotation } from "../physical-joint-targets/preparePhysicalJointRelativeRotation";

export function preparePhysicalSwingReferenceCompute(
  joints: readonly IAutoMoviePhysicalJoint[],
): (
  moment: AutoMovieEnginePhysicalSwingReference.IInput,
) => IAutoMovieRigidTransform[] {
  const children: Record<string, number | undefined> = Object.create(null);
  const links: IPhysicalSwingReferenceComputeLink[] = joints.map(
    (joint: IAutoMoviePhysicalJoint, index: number): IPhysicalSwingReferenceComputeLink => {
      const parent: number = children[joint.parent] ?? -1;
      children[joint.child] = index;
      return {
        parent,
        relative:
          preparePhysicalJointRelativeRotation(joint),
        parentFrame: joint.parentFrame,
        childPosition: joint.childFrame.position,
        childInverse: inverse(
          joint.childFrame.rotation,
        ),
      };
    },
  );
  return (
    moment: AutoMovieEnginePhysicalSwingReference.IInput,
  ): IAutoMovieRigidTransform[] => {
    const share: number = Math.max(0, Math.min(1, moment.share));
    const out: IAutoMovieRigidTransform[] = [];
    for (const link of links) {
      const parent: IAutoMovieRigidTransform = out[link.parent] ?? moment.base;
      const turn: IAutoMovieQuaternion = prepareSlerp(
        link.relative(moment.actual),
        link.relative(moment.fit),
      )(share);
      const rotation: IAutoMovieQuaternion =
        normalize(
          multiply(
            multiply(
              multiply(
                parent.rotation,
                link.parentFrame.rotation,
              ),
              turn,
            ),
            link.childInverse,
          ),
        );
      const pivot: IAutoMovieVector3 = add(
        parent.position,
        rotateVector(
          parent.rotation,
          link.parentFrame.position,
        ),
      );
      out.push({
        position: subtract(
          pivot,
          rotateVector(
            rotation,
            link.childPosition,
          ),
        ),
        rotation,
      });
    }
    return out;
  };
}
