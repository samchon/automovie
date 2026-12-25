import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";

/**
 * The name of each goal, the section and the colour of its posts and crossbar,
 * and the net behind them. The rules read give the mouths only, so every size
 * of the nets and their stays is an estimate.
 */
export const FIELD_GOAL_FRAMES: Readonly<
  Record<AutoMovieArchetypeFieldGoal.Kind, Readonly<AutoMovieArchetypeFieldGoal.IFrame & { name: string; color: string; pocket: AutoMovieArchetypeFieldGoal.IPocket }>>
> = {
  footballGoal: {
    name: "football goal",
    section: "square",
    color: "#f7f7f7",
    pocket: { base: 2, crest: 0.9, pitch: 0.12, twine: 0.004, stay: 0.02 },
  },
  fieldHockeyGoal: {
    name: "field hockey goal",
    section: "square",
    color: "#f7f7f7",
    pocket: { base: 1.2, crest: 0.9, pitch: 0.045, twine: 0.003, stay: 0.02 },
  },
  handballGoal: {
    name: "handball goal",
    section: "square",
    color: "#f7f7f7",
    pocket: { base: 1, crest: 0.8, pitch: 0.1, twine: 0.004, stay: 0.015 },
  },
  iceHockeyGoal: {
    name: "ice hockey goal",
    section: "round",
    color: "#d53635",
    pocket: { base: 1, crest: 0.5, pitch: 0.04, twine: 0.003, stay: 0.015 },
  },
  lacrosseGoal: {
    name: "lacrosse goal",
    section: "round",
    color: "#d53635",
    pocket: { base: 2, crest: 0.1, pitch: 0.04, twine: 0.003, stay: 0.015 },
  },
};
