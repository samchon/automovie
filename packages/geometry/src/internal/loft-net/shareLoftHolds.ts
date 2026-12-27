import type { ILoftRimLine } from "./ILoftRimLine";

/** Sample both material shares at the same fraction as the turn, also across the closing line of a rim. */
export function shareLoftHolds(
  { holds: a }: Pick<ILoftRimLine, "holds">,
  { holds: b }: Pick<ILoftRimLine, "holds">,
  t: number,
): ILoftRimLine["holds"] {
  if (!a && !b) return undefined;
  const mix = (i: number): number => (a?.[i] ?? 1) * (1 - t) + (b?.[i] ?? 1) * t;
  return [mix(0), mix(1)];
}
