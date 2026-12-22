import type { CarrySolidBlendRailScalar } from "./CarrySolidBlendRailScalar";

/** Lift phase derivatives into a scalar with no transverse derivatives. */
export function carrySolidBlendRailPhaseJet(
  value: number,
  first: number,
  second: number,
): CarrySolidBlendRailScalar {
  return [value, 0, first, 0, 0, second];
}
