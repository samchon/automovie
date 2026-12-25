import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";

/**
 * Bring an authored number into its range and name the change.
 *
 * @param path Field of the authored record.
 * @param value Authored number.
 * @param least Lower end of the range, which also stands for no number at all.
 * @param most Upper end of the range.
 * @param findings Takes a finding when the number is changed.
 * @returns The nearest number inside the range.
 */
export function settleHumanValue(
  path: string,
  value: number,
  least: number,
  most: number,
  findings: IHumanAppearanceFinding[],
): number {
  if (value >= least && value <= most) return value;
  const drawn: number = value > most ? most : least;
  findings.push({
    path,
    reason: `${value} is outside ${least} to ${most}, and ${drawn} is drawn.`,
  });
  return drawn;
}
