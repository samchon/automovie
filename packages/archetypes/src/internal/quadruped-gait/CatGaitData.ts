/**
 * Male mean forelimb cycle period in seconds, Verdugo et al., Table 3.
 */
const STRIDE: number = 0.8;

/**
 * Mean ipsilateral hind-to-fore offset, Audet et al., overground trials.
 */
const FORE_LAG: number = 0.206;

export const CatGaitData = {
  STRIDE,
  FORE_LAG,
} as const;
