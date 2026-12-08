/**
 * Half the width of each shoulder axis's range, degrees, in the order flexion,
 * abduction, twist; null for an axis that does not move.
 */
export type IHumanBendStrainHalves = readonly [number | null, number | null, number | null];
