/**
 * The lateral share of the half width a quadrant guide stands at: the bust
 * line's and the scapular line's always, the anterior axillary line's away
 * from the axilla, the posterior axillary line's where the section gives none.
 */
export const HUMAN_TRUNK_GUIDES_SHARE: Readonly<
  Record<
    "bustLine" | "anteriorAxillary" | "posteriorAxillary" | "scapular",
    number
  >
> = {
  bustLine: 0.65,
  anteriorAxillary: 0.9,
  posteriorAxillary: 0.9,
  scapular: 0.55,
};
