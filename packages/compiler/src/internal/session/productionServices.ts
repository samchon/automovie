import { AutoMovieFilmOperations } from "@automovie/film";
import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
} from "@automovie/geometry";
import { AutoMovieHumanModel } from "@automovie/human";
import type { IAutoMovieCompilerRegistry } from "@automovie/interface";
import { AutoMovieKinematicsMotion } from "@automovie/kinematics";
import { AutoMoviePhysicsGarment } from "@automovie/physics";

import { installStaging } from "../staging/installStaging";
import type { IServiceHost } from "./IServiceHost";
import type { IServices } from "./IServices";

/** Installation functions only. The session owns every registration and binding. */
export const productionServices: IServices = Object.freeze({
  model: (registry: IAutoMovieCompilerRegistry, { generators }: IServiceHost) =>
    AutoMovieGeometryModel.install(registry, [
      AutoMovieHumanModel.provider(AutoMoviePhysicsGarment),
      ...generators,
    ]),
  environment: AutoMovieGeometryEnvironment.install,
  motion: AutoMovieKinematicsMotion.install,
  staging: installStaging,
  film: AutoMovieFilmOperations.install,
});
