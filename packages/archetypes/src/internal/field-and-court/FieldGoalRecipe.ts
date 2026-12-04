import type { AutoMovieArchetypeFieldGoal } from "../../sport/AutoMovieArchetypeFieldGoal";

/*
 * The recipe values AutoMovieArchetypeFieldGoal publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace FieldGoalRecipe {
  /* Goals of the same rectangular frame family, in catalogue order. */
  export const KINDS: readonly AutoMovieArchetypeFieldGoal.Kind[] = [
    "footballGoal",
    "fieldHockeyGoal",
    "iceHockeyGoal",
    "lacrosseGoal",
    "handballGoal",
  ];
}
