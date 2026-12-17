/**
 * The four corners of a bed in the order their posts and casters are numbered:
 * the sign and the outer edge along X, then along Z.
 */
export const BED_CORNERS = [
  [1, 1, "max", 1, "max"],
  [2, -1, "min", 1, "max"],
  [3, 1, "max", -1, "min"],
  [4, -1, "min", -1, "min"],
] as const;
