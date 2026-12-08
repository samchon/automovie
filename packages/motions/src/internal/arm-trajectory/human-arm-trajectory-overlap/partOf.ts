import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";
import type { HumanArmPart } from "../kinematics/HumanArmPart";

/**
 * The audited part a segment of the arm is.
 */
export function partOf(owner: HumanArmSegment): HumanArmPart {
  return owner === "upper"
    ? "upperArm"
    : owner === "lower"
      ? "lowerArm"
      : "hand";
}
