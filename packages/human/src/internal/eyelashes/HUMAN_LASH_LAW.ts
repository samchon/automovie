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
 * - Source: `SamG-Coder/HumanGenProc@63a1591eea999e4c18aa57abc78348ad09da1212`
 *   (`crates/procedural/src/brows.rs:88-144`, `brows/surface.rs:246-277`, MIT
 *   License, Copyright (c) 2026 SamG-Coder and contributors): 3.0 mm medial
 *   exclusion, near-horizontal forward upper emergence (`0.08 rad ≈ 4.6 deg`)
 *   with progressive upward curl, wider lateral fan, `0.087 mm` upper and
 *   `0.065 mm` lower root diameters, and tapered fine distal tips.
 */
export const HUMAN_LASH_LAW: IHumanLashLaw = {
  upper: {
    medialExclusion: 0.003,
    lateralExclusion: 0.0014,
    density: 6840,
    cornerDensity: 0.4,
    jitter: 0.35,
    lengthRatio: 1,
    shortest: 0.32,
    peak: 0.62,
    lengthSpread: 0.15,
    lift: 4.6 * DEGREE,
    liftSpread: 6 * DEGREE,
    curl: 42 * DEGREE,
    curlSpread: 8 * DEGREE,
    curvatureRatio: 0.3,
    fan: 26 * DEGREE,
    fanSpread: 5 * DEGREE,
    diameter: 0.000087,
    taper: 0.08,
    taperStart: 0.45,
  },
  lower: {
    medialExclusion: 0.0035,
    lateralExclusion: 0.0014,
    density: 3010,
    cornerDensity: 0.4,
    jitter: 0.35,
    lengthRatio: 0.7,
    shortest: 0.32,
    peak: 0.62,
    lengthSpread: 0.15,
    lift: 12 * DEGREE,
    liftSpread: 5 * DEGREE,
    curl: 28 * DEGREE,
    curlSpread: 6 * DEGREE,
    curvatureRatio: 0.3,
    fan: 24 * DEGREE,
    fanSpread: 4 * DEGREE,
    diameter: 0.000065,
    taper: 0.08,
    taperStart: 0.45,
  },
  segments: 6,
  minimumShelfDepth: 0.0004,
};
