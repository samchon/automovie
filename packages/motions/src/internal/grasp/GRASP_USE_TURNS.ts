/**
 * The turns about a handle's axis tried for a grasp chosen for a use,
 * degrees: the whole way round in steps of 30, since the side the use needs
 * may be the far one. The authored side comes first and the far side last, so
 * a grip that holds the use is met early and the search drops dearer
 * candidates before fitting their poses.
 */
export const GRASP_USE_TURNS: readonly number[] = [
  0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180,
];
