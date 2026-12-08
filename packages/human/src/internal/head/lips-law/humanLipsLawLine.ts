import type { IHumanLipsLawInput } from "./IHumanLipsLawInput";

/**
 * Evaluate the closed oral-fissure line height relative to stomion at lateral
 * station `s` (mm) as a C-infinity even quadratic `-fall * (2s / width)^2`.
 *
 * Basis: `ESTIMATE` lowest-degree even smooth arch through `(0, 0)` with zero
 * median slope and `(±width/2, -fall)` at both cheilia.
 */
export function humanLipsLawLine(
  mouth: IHumanLipsLawInput,
  s: number,
): number {
  if (!(mouth.width > 0))
    throw new Error("lips law: mouth width must be positive");
  const t: number = Math.min(1, Math.abs((2 * s) / mouth.width));
  return -mouth.fall * t * t;
}
