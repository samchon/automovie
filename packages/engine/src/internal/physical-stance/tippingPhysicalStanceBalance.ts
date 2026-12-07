import type { AutoMovieEnginePhysicalStanceBalance } from "../../physics/AutoMovieEnginePhysicalStanceBalance";

export function tippingPhysicalStanceBalance(input: AutoMovieEnginePhysicalStanceBalance.ITippingInput): boolean {
  const rate: number =
    input.inertia > 0
      ? Math.hypot(input.momentum.x, input.momentum.z) / input.inertia
      : 0;
  return input.tilt + rate / input.omega > input.range;
}
