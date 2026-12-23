/**
 * Angle in radians by which a sight line may miss a bounding plane and still
 * count as inside it.
 *
 * It covers rounding only. {@link buildSightCone} leaves out planes of two rays
 * closer than 2^-20, so a unit normal keeps an error below 2^-32. Four times
 * that is a tenth of a micrometre at a hundred metres.
 */
export const SIGHT_SLACK: number = 1 / 1_073_741_824;
