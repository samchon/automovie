import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";

/** The section and the colour of each goal's posts and crossbar. */
export const FIELD_GOAL_FRAMES: Readonly<
  Record<AutoMovieArchetypeFieldGoal.Kind, { round: boolean; color: string }>
> = {
  footballGoal: { round: false, color: "#f7f7f7" },
  fieldHockeyGoal: { round: false, color: "#f7f7f7" },
  handballGoal: { round: false, color: "#f7f7f7" },
  iceHockeyGoal: { round: true, color: "#d53635" },
  lacrosseGoal: { round: true, color: "#d53635" },
};
