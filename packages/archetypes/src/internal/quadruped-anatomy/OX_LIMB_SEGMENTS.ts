import type { IOxLimbSegments } from "./IOxLimbSegments";

/**
 * Hakim 2019 Table 2 digital FH adult-female means, n = 24, metres; external
 * landmarks, not bones.
 */
export const OX_LIMB_SEGMENTS: Readonly<IOxLimbSegments> = {
  withers: 1.3658,
  fore: [0.3876, 0.3922, 0.2425],
  hind: [0.4745, 0.4497, 0.2855],
  neck: 0.3692,
};
