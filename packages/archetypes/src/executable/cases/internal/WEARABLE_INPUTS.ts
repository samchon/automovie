/** Synthetic wearable specimens for runtime cases only. */
export const WEARABLE_INPUTS = {
  helmet: {
    kind: "helmet", width: 0.21, height: 0.15, depth: 0.27,
    mass: 0.26, thickness: 0.02, holdShare: 0.6,
  },
  hat: {
    kind: "hat", width: 0.32, height: 0.11, depth: 0.176,
    thickness: 0.003, mass: 0.14,
  },
  watch: { kind: "watch", depth: 0.22, thickness: 0.002, strapWidth: 0.018 },
  spectacles: { kind: "spectacles", width: 0.14, mass: 0.03, thickness: 0.003 },
} as const;
