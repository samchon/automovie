/** Synthetic wearable specimens for runtime cases only. */
export const WEARABLE_INPUTS = {
  helmet: {
    kind: "helmet", width: 0.21, height: 0.15, depth: 0.27,
    mass: 0.26, thickness: 0.02, holdShare: 0.6,
  },
  hat: {
    kind: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176,
    thickness: 0.003, mass: 0.14,
  },
  watch: { kind: "watch", depth: 0.22, thickness: 0.002, strapWidth: 0.018 },
  spectacles: { kind: "spectacles", style: "eyeglasses", width: 0.14, mass: 0.03, thickness: 0.003 },
  diveMask: { width: 0.155, height: 0.08, mass: 0.2 },
  scubaSet: { length: 0.65, diameter: 0.18, mass: 17.5 },
  swimFin: { length: 0.375, width: 0.2, mass: 0.8 },
  laceUpShoe: { length: 0.27, width: 0.115, mass: 0.24 },
  stageFootwear: { length: 0.285, width: 0.135, height: 0.06, mass: 0.24 },
} as const;
