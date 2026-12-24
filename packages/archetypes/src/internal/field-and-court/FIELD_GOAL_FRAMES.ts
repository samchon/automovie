import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";

/**
 * The section and the colour of each goal's posts and crossbar, and the net
 * behind them where the author states none. The rules read give the mouths only,
 * so every size of the nets and their stays is authored.
 */
export const FIELD_GOAL_FRAMES: Readonly<
  Record<
    AutoMovieArchetypeFieldGoal.Kind,
    { round: boolean; color: string; pocket: AutoMovieArchetypeFieldGoal.IPocket }
  >
> = {
  footballGoal: {
    round: false,
    color: "#f7f7f7",
    pocket: { base: 2, crest: 0.9, pitch: 0.12, twine: 0.004, stay: 0.02 },
  },
  fieldHockeyGoal: {
    round: false,
    color: "#f7f7f7",
    pocket: { base: 1.2, crest: 0.9, pitch: 0.045, twine: 0.003, stay: 0.02 },
  },
  handballGoal: {
    round: false,
    color: "#f7f7f7",
    pocket: { base: 1, crest: 0.8, pitch: 0.1, twine: 0.004, stay: 0.015 },
  },
  iceHockeyGoal: {
    round: true,
    color: "#d53635",
    pocket: { base: 1, crest: 0.5, pitch: 0.04, twine: 0.003, stay: 0.015 },
  },
  lacrosseGoal: {
    round: true,
    color: "#d53635",
    pocket: { base: 2, crest: 0.1, pitch: 0.04, twine: 0.003, stay: 0.015 },
  },
};
