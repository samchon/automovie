import type { AutoMovieHumanHairline } from "@automovie/interface";

import type { IHumanHairline } from "./IHumanHairline";

const round: IHumanHairline = {
  front: 0.44,
  bell: 0,
  corner: 0.145,
  arch: 1.75,
  recession: 0,
  peak: -0.2,
  peakDepth: 0.17,
  sideburn: 0.15,
  sideburnTaper: 0.065,
  sideburnEnd: 0.44,
  overEar: 0.008,
  behindEar: 0.015,
  mastoid: -0.54,
  nape: -0.64,
  napeTaper: 0.14,
};

const mShaped: IHumanHairline = {
  front: 0.43,
  bell: 0,
  corner: 0.1,
  arch: 1.75,
  recession: 0.085,
  peak: -0.18,
  peakDepth: 0.19,
  sideburn: 0.19,
  sideburnTaper: 0.02,
  sideburnEnd: 0.2,
  overEar: 0.008,
  behindEar: 0.012,
  mastoid: -0.64,
  nape: -0.76,
  napeTaper: 0.035,
};

/**
 * Hairline of each label, all of one form.
 *
 * `round` and `mShaped` are calibrated. The others are described against the round one
 * and are that line with what the description changes: `bellShaped` has its middle about
 * 2 cm higher, by Zhang et al. 2026, PMC13597767, figure 1; `rectangular` runs level and
 * recedes mildly, ESTIMATE half as far as `mShaped`; `triangular` falls straight from the
 * middle to the temples.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): its female line is
 *   `round` and its male line `mShaped`
 */
export const HUMAN_DEFAULT_HAIRLINES: Readonly<Record<AutoMovieHumanHairline, IHumanHairline>> = {
  round,
  mShaped,
  bellShaped: { ...round, bell: 0.02 },
  rectangular: { ...round, corner: 0, recession: mShaped.recession / 2 },
  triangular: { ...round, arch: 1 },
};
