import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { length, subtract } from "../vectors/vector3";
import type { IPhysicalSpanPoseJointAnchors } from "./IPhysicalSpanPoseJointAnchors";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";

export function preparePhysicalSpanPoseAdmissible(
  joints: readonly IAutoMoviePhysicalJoint[],
  bones: readonly string[],
  limit: number,
): (poses: readonly (IAutoMovieRigidTransform | undefined)[]) => boolean {
  const anchors: readonly IPhysicalSpanPoseJointAnchors[] = joints.map(
    (joint: IAutoMoviePhysicalJoint): IPhysicalSpanPoseJointAnchors => ({
      parent: bones.indexOf(joint.parent),
      child: bones.indexOf(joint.child),
      parentAnchor: preparePhysicalSupportPoint(
        joint.parentFrame.position,
      ),
      childAnchor: preparePhysicalSupportPoint(
        joint.childFrame.position,
      ),
    }),
  );
  return (
    poses: readonly (IAutoMovieRigidTransform | undefined)[],
  ): boolean =>
    anchors.every((joint: IPhysicalSpanPoseJointAnchors): boolean => {
      const parent: IAutoMovieRigidTransform | undefined =
        poses[joint.parent];
      const child: IAutoMovieRigidTransform | undefined = poses[joint.child];
      if (!parent || !child) return true;
      return (
        length(
          subtract(
            joint.parentAnchor(parent),
            joint.childAnchor(child),
          ),
        ) <= limit
      );
    });
}
