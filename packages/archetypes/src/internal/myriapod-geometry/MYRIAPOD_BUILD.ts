import type { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";

/**
 * A centipede of few segments, every length a share of one; no specimen was measured,
 * and every value is a choice that its author may replace.
 */
export const MYRIAPOD_BUILD: AutoMovieArchetypeMyriapod.IBuild = {
  segments: 12,
  legless: 1,
  bend: 60,
  radius: 0.34,
  height: 0.62,
  leg: [
    [0.28, 0.58, -0.45],
    [0.85, 0.8, -0.55],
    [1.35, 0, -0.8],
  ],
  legRadius: 0.07,
  legJoints: [{}, { abduction: { least: 0, most: 0 }, twist: { least: 0, most: 0 } }],
  feeler: [
    [0.15, 0.7, -0.2],
    [0.9, 0.9, 1.4],
  ],
  feelerRadius: 0.04,
  feelerJoints: [{}],
};
