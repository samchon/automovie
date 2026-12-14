/**
 * Receive one capsule's push on one particle and the pushed point relative to
 * the capsule's midpoint, metres.
 */
export type SoftBodyCapsuleSpatialReaction = (
  id: string,
  particle: number,
  dx: number,
  dy: number,
  dz: number,
  rx: number,
  ry: number,
  rz: number,
) => void;
