import type { IHumanHairHelix } from "./IHumanHairHelix";

/**
 * Steps of a guide's axis that also resolve the turns of its curl.
 *
 * @param helix Curl, or null for straight hair.
 * @param axis Length of the axis, metres.
 * @param least Steps of a straight guide.
 */
export function countHumanHairSteps(
  helix: IHumanHairHelix | null,
  axis: number,
  least: number,
): number {
  return helix === null
    ? least
    : Math.max(least, Math.ceil(CHORDS * axis / helix.pitch));
}

/** Chords per turn, which hold a helix within 1 - cos(pi / 8) of its radius. */
const CHORDS: number = 8;
