import type { IAutoMovieResolveCenterOfMass } from "@automovie/interface";

import type { IPreparedMassModel } from "../../center-of-mass/IPreparedMassModel";

export type MassInput =
  | IAutoMovieResolveCenterOfMass.IModel
  | IPreparedMassModel;
