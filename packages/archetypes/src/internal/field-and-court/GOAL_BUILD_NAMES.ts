import "@automovie/core";

import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";

/**
 * The display names retained from the saved goal dispatcher.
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
