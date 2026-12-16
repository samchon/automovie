import type { IHumanLashLaw } from "./IHumanLashLaw";

/** Radians per degree. */
const DEGREE: number = Math.PI / 180;

/**
 * Lash law shared by every generated person. No value is chosen by the
 * person's sex, age or ancestry.
 *
 * - Source: Kikuchi et al., A study of normal eyelashes in Japanese
 *   individuals, Global Dermatology 2 (oatext GOD-2-123), counted the
 *   central 2 mm of each lid in 50 Japanese volunteers: 12.12 and 15.24
 *   upper lashes and 5.80 and 6.24 lower lashes for men and women; mean
 *   lengths 7.33 and 7.47 mm upper, 4.98 and 5.56 mm lower. The densities
 *   are the midpoints of the two group means, 6.84 and 3.01 lashes per
 *   millimetre (ESTIMATE as a single law). The lower row's longest lash is
 *   0.7 of the upper row's, the ratio of those mean lengths, 0.68 and 0.74
 *   (ESTIMATE for longest lashes).
 * - Source: StatPearls (statpearls.com/point-of-care/23996): the upper and
 *   lower puncta lie 5 and 6 mm lateral to the medial canthal edge;
 *   eMedicine gives 6 and 6.5 mm. ESTIMATE: lashes start at the punctum.
 * - Na et al. (2006), Br J Dermatol 155(6):1170-1176, PMID 17107385,
 *   measured upper lashes from lateral photographs, lift between the lash
 *   root and the lid margin and curl between root and tip. Lift is that
 *   angle here and curl the shaft's whole turn. Their values are not used.
 * - Source, qualitative: On the correlation between the curvature of the
 *   human eyelash and its geometrical features (2018), PMID 30078421,
 *   measured greater curvature at the root than at the tip on three lashes
 *   of one person. The linear fall and its ratio are ESTIMATE.
 * - ESTIMATE: corner density, length profile, spreads, fan, diameter and
 *   taper, from inspection, pending measured distributions.
 */
export const HUMAN_LASH_LAW: IHumanLashLaw = {
  upper: {
    medialExclusion: 0.005,
    lateralExclusion: 0.002,
    density: 6840,
    cornerDensity: 0.4,
    jitter: 0.35,
    lengthRatio: 1,
    shortest: 0.45,
    peak: 0.6,
    lengthSpread: 0.15,
    lift: 25 * DEGREE,
    liftSpread: 5 * DEGREE,
    curl: 45 * DEGREE,
    curlSpread: 8 * DEGREE,
    curvatureRatio: 0.3,
    fan: 20 * DEGREE,
    fanSpread: 4 * DEGREE,
    diameter: 0.0001,
    taper: 0.2,
    taperStart: 0.5,
  },
  lower: {
    medialExclusion: 0.006,
    lateralExclusion: 0.002,
    density: 3010,
    cornerDensity: 0.4,
    jitter: 0.35,
    lengthRatio: 0.7,
    shortest: 0.45,
    peak: 0.6,
    lengthSpread: 0.15,
    lift: 15 * DEGREE,
    liftSpread: 5 * DEGREE,
    curl: 30 * DEGREE,
    curlSpread: 6 * DEGREE,
    curvatureRatio: 0.3,
    fan: 20 * DEGREE,
    fanSpread: 4 * DEGREE,
    diameter: 0.00008,
    taper: 0.2,
    taperStart: 0.5,
  },
  segments: 6,
  minimumShelfDepth: 0.0004,
};
