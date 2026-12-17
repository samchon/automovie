/**
 * The section's centre's offset ahead of the bone: with the section reaching
 * `ahead` in front of its centre and `behind` it, the bone stands where the
 * front share of the depth lies ahead of it.
 *
 * @param front The front share.
 * @param ahead Reach of the section in front of its centre, mm.
 * @param behind Reach of the section behind its centre, mm.
 * @returns The centre's offset ahead of the bone, mm.
 */
export function humanLegMassPriorOffset(
  front: number,
  ahead: number,
  behind: number,
): number {
  return front * (ahead + behind) - ahead;
}
