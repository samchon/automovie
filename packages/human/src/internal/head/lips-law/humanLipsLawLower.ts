import type { IHumanLipsLawInput } from "./IHumanLipsLawInput";
import { humanLipsLawLine } from "./humanLipsLawLine";

/**
 * Evaluate the lower vermilion border height at lateral station `s` (mm),
 * descending from `-lower` below stomion at the median to meet the oral
 * fissure line at both cheilia by an even parabola.
 *
 * Basis: `ESTIMATE` lowest-degree even smooth arch through median labrale
 * inferius and both commissures.
 */
export function humanLipsLawLower(
  mouth: IHumanLipsLawInput,
  s: number,
): number {
  if (!(mouth.width > 0))
    throw new Error("lips law: mouth width must be positive");
  if (mouth.lower < 0)
    throw new Error("lips law: lower vermilion height must be non-negative");
  const t: number = Math.min(1, Math.abs((2 * s) / mouth.width));
  return humanLipsLawLine(mouth, s) - mouth.lower * (1 - t * t);
}
