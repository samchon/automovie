import type { IHumanFacePriors } from "./IHumanFacePriors";

/**
 * Published population baseline for {@link IHumanFacePriors}.
 *
 * Every entry records its literature provenance and read status; none is fitted
 * from any single experimental specimen. Entries marked provisional remain
 * immature until verified against full-text multi-subject cohorts.
 */
export const HUMAN_FACE_PRIORS_PUBLISHED: IHumanFacePriors = {
  // Source: Hona & Stephan 2024 (Int J Legal Med, full text): mean of upper (12.0 mm, n=14,894) and lower (13.5 mm, n=14,425).
  lipMarginTissueMm: (12.0 + 13.5) / 2,
  // Provisional (snippet only): Korean J Phys Anthropol 2013, 200 sides of 100 young Korean adults.
  modiolusLateralMm: 14.4,
  modiolusBelowMm: 1.6,
  // Source: Van der Walt & Oettle 2025 (CBCT, n=55 white South African women, bilateral means).
  orbitBreadthMm: 40.5,
  orbitHeightMm: 37.3,
  globeAxialMm: 23.4,
  // Source: Migliori & Gladstone 1984 (n=681 adults, white women mean; abstract + EyeWiki definition).
  hertelMm: 15.4,
  // Source: ANSUR II women (n=1,986), public anthropometric table.
  interpupillaryMm: 61.7,
  // Source: Legan & Burstone 1980 as quoted by Naini et al. 2017 (full text), 4 +/- 2 mm.
  labiomentalDepthMm: 4,
  // Source: Hykin & Bron 1992 as quoted by Zhu et al. 2022 (full text): upper 1.95 +/- 0.07 mm, lower 1.87 +/- 0.06 mm.
  lidMarginUpperMm: 1.95,
  lidMarginLowerMm: 1.87,
  // Source: Surve et al. 2018 (Indian J Ophthalmol 66:383-388, PMC5859591, full text): 1.612 +/- 0.205 mm (19 normal lids).
  upperLidThicknessMm: 1.61,
  // Source: Ozkul et al. 2013 (abstract, 50 women and 50 men, Turkish): 3.45 +/- 0.66 mm female, 3.99 +/- 0.69 mm male.
  alarWallFemaleMm: 3.45,
  alarWallMaleMm: 3.99,
  // Source: Beyron arbitrary hinge point (PMC11566610, PMC10502393, full text): 13 mm anterior to posterior tragus margin.
  beyronMm: 13,
  // Provisional (snippet only): finite helical axis rotation at maximal opening, 24.3 +/- 4.2 deg.
  jawOpeningDeg: 24.3,
};
