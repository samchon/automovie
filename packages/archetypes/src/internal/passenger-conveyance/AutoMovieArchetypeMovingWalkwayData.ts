/**
 * The planning guide read for every autowalk figure below.
 */
const KONE: string =
  "KONE Planning Guide for Escalators & Autowalks, sections 5.3, 5.4, 5.8 and 5.12 (https://www.kone.co.uk/Images/Escalator%20planning%20guide%20GBIR_tcm45-86614.pdf)";

/**
 * Construction sizes the guide does not give, provisional.
 */
const ESTIMATE: string =
  "Coarse film-set construction estimate; no source read gives it";

export const AutoMovieArchetypeMovingWalkwayData = {
  KONE,
  ESTIMATE,
} as const;
