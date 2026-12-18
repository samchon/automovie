import type { IHumanHairline } from "./IHumanHairline";

/**
 * Two calibrated hairlines.
 *
 * Source: `CANONICAL_6ZONE_DEFAULTS` in CharBaby's
 * src/charbaby/hair/canonical_scalp.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors). `sideburnTaper` is the branch on sex inside its
 * `build_anatomical_6zone_scalp_prior`. Its female line has no recession, which
 * is the `round` contour. Its male line recedes at the temples, which is the
 * `mShaped` one.
 */
export const HUMAN_HAIRLINE: {
  readonly round: IHumanHairline;
  readonly mShaped: IHumanHairline;
} = {
  round: {
    front: 0.44, corner: 0.145, recession: 0, peak: -0.2, peakDepth: 0.17,
    sideburn: 0.15, sideburnTaper: 0.065, sideburnEnd: 0.44, overEar: 0.008, behindEar: 0.015,
    mastoid: -0.54, nape: -0.64, napeTaper: 0.14,
  },
  mShaped: {
    front: 0.43, corner: 0.1, recession: 0.085, peak: -0.18, peakDepth: 0.19,
    sideburn: 0.19, sideburnTaper: 0.02, sideburnEnd: 0.2, overEar: 0.008, behindEar: 0.012,
    mastoid: -0.64, nape: -0.76, napeTaper: 0.035,
  },
};
