import type { IHumanMouthTongueLaw } from "./IHumanMouthTongueLaw";

/**
 * The resting tongue's sections. ESTIMATE: the mean of two tongues, those of the average young
 * woman and man of MakeHuman, cut across their length at each share.
 *
 * @reference MakeHuman community, MPFB2, src/mpfb/data at d9648f3257a0b9712281d466245f30d656250154 (CC0); https://github.com/makehumancommunity/mpfb2
 */
export const HUMAN_MOUTH_PRIOR_TONGUE: IHumanMouthTongueLaw = {
  shares: [0.12, 0.3, 0.5, 0.7, 0.88],
  bottom: [0.163, 0.294, 0.471, 0.478, 0.432],
  centre: [0.515, 0.784, 0.804, 0.723, 0.516],
  top: [0.826, 0.965, 0.972, 0.901, 0.752],
  width: [1, 0.976, 0.949, 0.874, 0.702],
  tip: 0.483,
  height: 0.379,
};
