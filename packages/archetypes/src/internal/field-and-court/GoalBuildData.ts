import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * Model coordinates in metres.
 */
const v: typeof AutoMovieEngineVector3.create = AutoMovieEngineVector3.create;

export const GoalBuildData = {
  v,
} as const;
