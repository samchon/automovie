import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { kindsOf } from "../authored-measures/kindsOf";

/** Goals of the same rectangular frame family, in catalogue order. */
export const FIELD_GOAL_KINDS: readonly AutoMovieArchetypeFieldGoal.Kind[] = kindsOf<AutoMovieArchetypeFieldGoal.Kind>(
  {
    footballGoal: true,
    fieldHockeyGoal: true,
    iceHockeyGoal: true,
    lacrosseGoal: true,
    handballGoal: true,
  },
);
