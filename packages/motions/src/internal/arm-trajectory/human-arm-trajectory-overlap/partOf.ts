import type { HumanArmPart } from "../kinematics/HumanArmPart";
import type { HumanArmSegment } from "../../arm-shape/HumanArmSegment";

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
