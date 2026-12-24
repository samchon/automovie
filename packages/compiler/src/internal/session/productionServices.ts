import { AutoMovieFilmOperations } from "@automovie/film";
import { AutoMovieGeometryEnvironment, AutoMovieGeometryModel } from "@automovie/geometry";
import { AutoMovieHumanModel } from "@automovie/human";
import { AutoMovieKinematicsMotion } from "@automovie/kinematics";
import { AutoMoviePhysicsGarment } from "@automovie/physics";

import { installStaging } from "../staging/installStaging";
import type { IServices } from "./IServices";

/** Installation functions only. The session owns every registration and binding. */
export const productionServices: IServices = Object.freeze({
  model: AutoMovieGeometryModel.install,
  human: (registry: Parameters<IServices["human"]>[0]) => AutoMovieHumanModel.install(registry, AutoMoviePhysicsGarment),
  environment: AutoMovieGeometryEnvironment.install,
  motion: AutoMovieKinematicsMotion.install,
  staging: installStaging,
  film: AutoMovieFilmOperations.install,
});
