/**
 * The orientation of a hanger toward the wearer's body on a carrier's `-X`
 * side, its `+X` along the carrier's front.
 */
export const FACING_WEARER = {
  out: { x: -1, y: 0, z: 0 },
  along: { x: 0, y: 0, z: 1 },
} as const;
