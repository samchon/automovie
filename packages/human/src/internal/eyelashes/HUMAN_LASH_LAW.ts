import type { IHumanLashLaw } from "./IHumanLashLaw";

/**
 * Lash law shared by every generated person.
 *
 * The contract's authored length keeps the ratio of the upper lashes to the lower.
 * ESTIMATE: a fifth more upper lashes than the source, whose row leaves gaps on a
 * woman, and an inner end of 6 mm instead of 3, for no lash stands beside the
 * caruncle. The source counts the lashes of its one lid, and here a longer lid has more.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): upper row proportions
 *   (8.15 mm) and bare ends of the lid
 * @reference Thibaut et al. (2010); Na et al. (2006): lower-lid lash density, calibre,
 *   length ratio (~0.44x upper, 3.6 mm vs 8.15 mm), and gentler downward emergence
 */
export const HUMAN_LASH_LAW: IHumanLashLaw = {
  upper: {
    ranks: 5,
    perMm: 5.05,
    active: 150 / 180,
    length: 1,
    diameter: 0.000087,
    angle: 0.08,
    angleSpread: 0.13,
    curl: 1.1,
  },
  lower: {
    ranks: 2,
    perMm: 1.6,
    active: 78 / 117,
    length: 3.6 / 8.15,
    diameter: 0.000048,
    angle: 0.42,
    angleSpread: 0.12,
    curl: 0.73,
  },
  segments: 9,
  margin: 0.002,
  medialExclusion: 0.006,
  lateralExclusion: 0.0005,
};
