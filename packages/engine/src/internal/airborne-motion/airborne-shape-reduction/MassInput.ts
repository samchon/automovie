import type { IAutoMovieResolveCenterOfMass } from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../../kinematics/AutoMovieEngineKinematics";

export type MassInput =
  | IAutoMovieResolveCenterOfMass.IModel
  | AutoMovieEngineKinematics.IPreparedMassModel;
