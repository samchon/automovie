import type { AutoMovieArchetypeBird } from "../../../../templates/animals/AutoMovieArchetypeBird";

/**
 * The pigeon's build, each measured value under its source. Every other value
 * is an estimate, and an author can state over each.
 */
export const BIRD_BUILD: AutoMovieArchetypeBird.IBuild = {
  // Johnston (1990), Variation in size and shape in pigeons, Columba livia, Wilson
  // Bulletin 102:213-225, table 2, the means of 105 adult males
  // (https://sora.unm.edu/sites/default/files/journals/wilson/v102n02/p0213-p0225.pdf).
  humerus: 0.0454,
  ulna: 0.0549,
  tibiotarsus: 0.0581,
  tarsometatarsus: 0.0317,
  // The midpoint of the two Archangel pigeons in Cole and Hollander (1950), The
  // American Naturalist 84:275-307, table IV
  // (https://www.jstor.org/stable/2458113).
  middleToe: 0.029,
  // Estimated: the middle of the family's published length.
  boneLength: 0.33,
  // Estimated.
  tarsusSlope: 22.5,
  tibiaSlope: 30,
  // The least passive travel of three guineafowl in Kambic, Roberts and Gatesy
  // (2017), 3-D range of motion envelopes, J. Anat. 231:906-920 (DOI
  // 10.1111/joa.12680): flexion of the knee and ankle 162 to 176, twist of the
  // knee 78 to 88 and of the ankle 36 to 46, and sideways 35 to 45 at the hip,
  // which the body hides here. Where rest lies within them is an estimate.
  kneeFlexion: 162,
  kneeAbduction: 35,
  kneeTwist: 78,
  hockFlexion: 162,
  hockTwist: 36,
  // Estimated.
  toeTurn: 90,
  // 0.647 m of span and 0.064 m^2 of area in Pennycuick (1990), Predicting
  // wingbeat frequency and wavelength of birds, J. Exp. Biol. 150:171-185 (DOI
  // 10.1242/jeb.150.1.171).
  aspectRatio: { operator: "/", left: { operator: "*", left: 0.647, right: 0.647 }, right: 0.064 },
  // Estimated from here on.
  trunkRadius: 0.1,
  trunkReach: 0.21,
  neckRise: 0.1,
  neckReach: 0.08,
  neckRadius: 0.045,
  headRadius: 0.07,
  bill: 0.07,
  billRadius: 0.012,
  tailWidth: 0.22,
  wingThickness: 0.012,
  shoulderAhead: 0.12,
  legRadius: 0.012,
  shoulderInset: 0.7,
  legInset: 0.25,
  shoulderRise: 0.5,
  neckRoot: 0.5,
  tailRoot: 0.5,
  billRoot: 0.8,
  tibiaHidden: 0.5,
  armChord: 1.15,
  tipChord: 0.45,
  leadShare: 0.15,
  stroke: 90,
  tuck: 90,
};
