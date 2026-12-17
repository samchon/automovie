import type { PhysicalContactBindingAdmissionBody } from "./PhysicalContactBindingAdmissionBody";
import type { PhysicalContactBindingAdmissionCoordinates } from "./PhysicalContactBindingAdmissionCoordinates";
import { deferPhysicalContactPreparation } from "./deferPhysicalContactPreparation";
import { preparePhysicalContactTargetBones } from "./preparePhysicalContactTargetBones";

/**
 * A row selects the chains that can move its relationships. Their joint-axis
 * counts are fixed, and self-avoidance selects all of them unconditionally.
 */
export function preparePhysicalContactBindingAdmissionCoordinates(
  body: PhysicalContactBindingAdmissionBody,
  hasSelf: boolean,
): PhysicalContactBindingAdmissionCoordinates {
  const joints = deferPhysicalContactPreparation(() =>
    body.profile.joints.map((joint) => ({
      child: joint.child,
      count: deferPhysicalContactPreparation(
        () => joint.axes.filter((axis) => axis.maximum > axis.minimum).length,
      ),
    })),
  );
  if (hasSelf) {
    const total: () => number = deferPhysicalContactPreparation(() =>
      joints().reduce((sum, joint) => sum + joint.count(), 0),
    );
    return total;
  }
  const bonesOf: ReturnType<typeof preparePhysicalContactTargetBones> =
    preparePhysicalContactTargetBones(body.profile, undefined);
  return (bindings, pointBounds): number => {
    const bones: readonly string[] = bonesOf({ bindings, pointBounds });
    return joints().reduce(
      (sum, joint) => sum + (bones.includes(joint.child) ? joint.count() : 0),
      0,
    );
  };
}
