import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";

/**
 * Each goal, hoop and net kind's readable name.
 */
export const GOAL_BUILD_NAMES: Readonly<Record<AutoMovieArchetypeGoal.Kind, string>> = {
  footballGoal: "football goal",
  fieldHockeyGoal: "field hockey goal",
  iceHockeyGoal: "ice hockey goal",
  lacrosseGoal: "lacrosse goal",
  handballGoal: "handball goal",
  basketballHoop: "basketball hoop",
  volleyballNet: "volleyball net",
  tennisNet: "tennis net",
};
