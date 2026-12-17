/**
 * How a warped hand or foot is brought onto its path where its limb cannot
 * keep the authored rotation.
 *
 * The end joint moves again by what the effector still misses, for at most
 * `rounds` rounds and until the miss is within `tolerance` metres.
 */
export const WARP_FIT: { readonly rounds: number; readonly tolerance: number } =
  { rounds: 16, tolerance: 1e-9 };
