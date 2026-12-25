import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";

/**
 * What a sport's racket measures where its author says nothing and no maker's
 * figure is drawn, by kind, metres.
 *
 * A badminton frame and a padel racket's length stand at the greatest value of
 * their rules, which `RACKET_RULES` names. The rest is estimated.
 */
export const RACKET_REFERENCE = {
  tennis: { stringGauge: 0.0013 },
  badminton: {
    headWidth: 0.23,
    headLength: 0.28,
    stringGauge: 0.0007,
    rimWidth: 0.007,
  },
  squash: { stringGauge: 0.0012, rimWidth: 0.01 },
  tableTennis: {},
  padel: { length: 0.455 },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeRacket.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeRacket.Dimension, number>>>
  >
>;
