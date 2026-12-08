/** Receive one capsule's push on one particle, metres. */
export type SoftBodyCapsuleReaction = (
  id: string,
  particle: number,
  dx: number,
  dy: number,
  dz: number,
) => void;
