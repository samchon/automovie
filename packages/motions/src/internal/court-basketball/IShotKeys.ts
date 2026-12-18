import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IBasketballGoalSpec } from "./IBasketballGoalSpec";

/** The keys of one hand's path, for either side. */
export type IShotKeys = Readonly<
  Record<
    "gather" | "lift" | "release" | "follow",
    Readonly<Record<AutoMovieHumanSide, IBasketballGoalSpec>>
  >
>;
