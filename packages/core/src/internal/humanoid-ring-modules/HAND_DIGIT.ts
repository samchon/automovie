/*
 * A phalanx of the hand: the physical profile gives it a girth-radius capsule
 * rather than the hull of its rings (`AutoMovieHumanCanonicalSolids`' own
 * `DIGIT`), so its drawn rings are kept within that capsule.
 */
export const HAND_DIGIT: RegExp =
  /(?:Thumb|Index|Middle|Ring|Little)(?:Metacarpal|Proximal|Intermediate|Distal)$/;
