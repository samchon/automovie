import type { IHumanBreastProjectionParams } from "../../internal/trunk-connections/breast-projection/IHumanBreastProjectionParams";

/**
 * F1 specimen parameter preset for affine breast projection scaling,
 * chest-wall / mound attachment load sharing, and inframammary fan fairing
 * (`Own` / `ESTIMATE` in `f1-rules.md`).
 *
 * Basis and provenance:
 * - `margin = 0.5` (`ESTIMATE`): trunk axial scale fades over 50% of port loop
 *   radius (~28 mm along station); under shared attachment load, grows by
 *   `sharedMarginGrowth = 0.4` up to 90% of port radius.
 * - `netStationMm = 4`, `netPhaseRad = 0.03` (`ESTIMATE`): bicubic B-spline
 *   quasi-interpolant relief grid spacing on the trunk chart.
 * - `attachment` (`ESTIMATE`, checked on F1 tissue extremes with MPFB2
 *   superior chest-wall cup distribution reference): forward excess factor 2,
 *   rearward retreat cap 0.5 of exposed mound span, inner footprint fade
 *   `[0.25, 0.65]`, superior-inferior fold cosine fade `offset 0.48 / span 0.65`,
 *   negative lower-fold retention 0.8, underbust rise 19 mm, proximal cubic
 *   taper share 0.72 at 2 mm pitch.
 * - `fanFill` (`Own` / `ESTIMATE`): 4 mm thin-plate fairing centered at band
 *   address `stationShare = 0.287`, `phase = 1.9574 rad` (~0.23 mm from F1's
 *   original fan datum).
 *
 * Provisional status: single-specimen calibrated preset; multi-subject bare
 * underbust/bust imaging is required to replace these provisional priors.
 */
export const HUMAN_F1_BREAST_PROJECTION_PARAMS: IHumanBreastProjectionParams = {
  margin: 0.5,
  netStationMm: 4,
  netPhaseRad: 0.03,
  attachment: {
    forwardExcessFactor: 2,
    rearwardSpanShare: 0.5,
    sharedMarginGrowth: 0.4,
    innerFadeStart: 0.25,
    innerFadeSpan: 0.4,
    upperCosOffset: 0.48,
    upperCosSpan: 0.65,
    lowerNegativeRetention: 0.8,
    underbustRiseMm: 19,
    proximalTaperShare: 0.72,
    proximalPitchMm: 2,
  },
  fanFill: {
    stationShare: 0.287,
    phase: 1.9574,
    radiusMm: 4,
  },
};
