import type { AutoMovieHumanSexPair } from "@automovie/interface";

/**
 * The natural waist's place on the span from trochanterion to cervicale,
 * women and men: ANSUR 1988, 0.3564 (SD 0.0335) and 0.3361 (0.0218), the
 * per-subject share's mean (`docs/sources/ansur-1988.md`). The default of an
 * unknown natural waist height is this share of the person's own span.
 */
export const HUMAN_BODY_ANATOMY_WAIST_HEIGHT_SHARE: AutoMovieHumanSexPair<number> = [
  0.3564, 0.3361,
];
