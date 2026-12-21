import { editHumanJointSketches } from "../../conic/measured-section/editHumanJointSketches";
import type { HumanArmSketch } from "./HumanArmSketch";

/**
 * Replace complete rows by joint and signed offset. The socket owns its
 * shoulder samples. Preserve the stations and winding on both sides.
 */
export function editHumanArmSketches(
  original: readonly HumanArmSketch[],
  input: unknown,
): HumanArmSketch[] {
  return editHumanJointSketches(original, input, "shoulder");
}
