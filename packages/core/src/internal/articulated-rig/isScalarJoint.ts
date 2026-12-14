import type { IArticulatedJoint } from "./IArticulatedJoint";

/** Whether an admitted joint moves along or about one axis. */
export function isScalarJoint(joint: IArticulatedJoint | undefined): boolean {
  return (
    joint !== undefined &&
    (joint.type === "revolute" ||
      joint.type === "continuous" ||
      joint.type === "prismatic")
  );
}
