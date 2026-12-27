import { AutoMovieFilmOperations } from "@automovie/film";
import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
} from "@automovie/geometry";
import type { IAutoMovieCompilerRegistry } from "@automovie/interface";
import { AutoMovieKinematicsMotion } from "@automovie/kinematics";

import { installStaging } from "../staging/installStaging";
import type { IServiceHost } from "./IServiceHost";
import type { IServices } from "./IServices";
import { modelProviders } from "./modelProviders";

/** Installation functions only. The session owns every registration and binding. */
export const productionServices: IServices = Object.freeze({
  model: (
    registry: IAutoMovieCompilerRegistry,
    { generators, modelFactories }: IServiceHost,
  ) =>
    AutoMovieGeometryModel.install(registry, [
      ...modelProviders(modelFactories),
      ...generators,
    ]),
  environment: AutoMovieGeometryEnvironment.install,
  motion: AutoMovieKinematicsMotion.install,
  staging: installStaging,
  film: AutoMovieFilmOperations.install,
});
