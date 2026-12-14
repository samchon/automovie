import type { AutoMovieCoreKinematicsTypes } from "../../../kinematics/AutoMovieCoreKinematicsTypes";

export type IRates = readonly (
  | AutoMovieCoreKinematicsTypes.IAutoMovieCoreKinematicsBoneRate
  | undefined
)[];
