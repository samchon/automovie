import type { AutoMovieEngineKinematicsTypes } from "../../../kinematics/AutoMovieEngineKinematicsTypes";

export type IRates = readonly (
  | AutoMovieEngineKinematicsTypes.IAutoMovieEngineKinematicsBoneRate
  | undefined
)[];
