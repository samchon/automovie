import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";

/**
 * What a racket measures where its author says nothing and no maker's figure is
 * drawn, by kind, metres and degrees.
 *
 * A badminton frame and a padel racket's length stand at the greatest value of
 * their rules, which `RACKET_RULES` names. The rest is authored.
 */
export const RACKET_REFERENCE = {
  tennis: { stringGauge: 0.0013, shoulderAngle: 45 },
  badminton: {
    headWidth: 0.23,
    headLength: 0.28,
    stringGauge: 0.0007,
    rimWidth: 0.007,
    shoulderAngle: 45,
  },
  squash: { stringGauge: 0.0012, rimWidth: 0.01, shoulderAngle: 45 },
  tableTennis: { shoulderAngle: 35 },
  padel: {
    length: 0.455,
    rimWidth: 0.02,
    holeDiameter: 0.011,
    holePitch: 0.022,
    shoulderAngle: 45,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeRacket.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeRacket.Dimension, number>>>
  >
>;
