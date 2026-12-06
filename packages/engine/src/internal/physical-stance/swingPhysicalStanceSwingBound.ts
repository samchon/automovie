import type { AutoMovieEnginePhysicalStanceSwing } from "../../physics/AutoMovieEnginePhysicalStanceSwing";

export function swingPhysicalStanceSwingBound(input: AutoMovieEnginePhysicalStanceSwing.ISwingBoundInput): number {
  return input.torque / (input.effective * input.length);
}
