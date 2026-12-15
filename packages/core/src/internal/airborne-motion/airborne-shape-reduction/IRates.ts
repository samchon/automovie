import type { AutoMovieCoreKinematicsTypes } from "../../../kinematics/forward/AutoMovieCoreKinematicsTypes";

export type IRates = readonly (
  | AutoMovieCoreKinematicsTypes.IAutoMovieCoreKinematicsBoneRate
  | undefined
)[];
