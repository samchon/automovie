import type { AutoMovieCorePhysicalStanceSwing } from "../../physics/AutoMovieCorePhysicalStanceSwing";

export function swingPhysicalStanceSwingBound(input: AutoMovieCorePhysicalStanceSwing.ISwingBoundInput): number {
  return input.torque / (input.effective * input.length);
}
