import type { AutoMovieHumanSexPair } from "@automovie/interface";

/**
 * Thoracic kyphotic angle by sex, degrees, the default of an unknown one:
 * the surface-topography means of Bioengineering 2022 (PMC9774435) Table 4,
 * 50.1 (SD 8.2) women and 49.6 (8.6) men (`trunk/AutoMovieHumanTrunkBackProfile`).
 */
export const HUMAN_BODY_ANATOMY_KYPHOTIC_ANGLE: AutoMovieHumanSexPair<number> = [
  50.1, 49.6,
];
