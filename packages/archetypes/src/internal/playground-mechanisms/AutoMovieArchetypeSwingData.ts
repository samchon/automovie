/**
 * The seat clearance read for a single-user swing at rest.
 */
const EN1176: string =
  "EN 1176-2 single-user swing seat clearance at rest, 350 mm, as a third-party summary states it (https://www.scribd.com/document/521625147/BS-EN-1176-2-2017); not read in the standard itself";

/**
 * Construction sizes no source read gives, provisional.
 */
const ESTIMATE: string =
  "Coarse playground construction estimate; no source read gives it";

export const AutoMovieArchetypeSwingData = {
  EN1176,
  ESTIMATE,
} as const;
