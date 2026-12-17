import type { AutoMovieCorePhysicalStanceBalance } from "../../physics/dynamics/AutoMovieCorePhysicalStanceBalance";

export function tippingPhysicalStanceBalance(
  input: AutoMovieCorePhysicalStanceBalance.ITippingInput,
): boolean {
  const rate: number =
    input.inertia > 0
      ? Math.hypot(input.momentum.x, input.momentum.z) / input.inertia
      : 0;
  return input.tilt + rate / input.omega > input.range;
}
