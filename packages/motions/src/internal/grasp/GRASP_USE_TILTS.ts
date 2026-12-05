/**
 * The tilts of the hand about its approach tried for a grasp chosen for a
 * use, degrees, the untilted grip first: up to 60 either way, the oblique
 * grip a blade held along the forearm takes with the rest left to the wrist's
 * deviation (provisional; a grasp chosen for the reach alone tries up to
 * 45).
 */
export const GRASP_USE_TILTS: readonly number[] = [
  0, 15, -15, 30, -30, 45, -45, 60, -60,
];
