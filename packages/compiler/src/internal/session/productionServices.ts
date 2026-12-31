import { AutoMovieFilmOperations } from "@automovie/film";
import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
} from "@automovie/geometry";
import type { IAutoMovieCompilerRegistry } from "@automovie/interface";
import { AutoMoviePhysicsModelSweep } from "@automovie/physics";

import { installMotion } from "../placed-continuity/installMotion";
import { installStaging } from "../staging/installStaging";
import type { IServiceHost } from "./IServiceHost";
import type { IServices } from "./IServices";
import { installParts } from "./part-model/installParts";
import { prepareEnvironmentWaves } from "./prepareEnvironmentWaves";

/** Installation functions only. The session owns every registration and binding. */
export const productionServices: IServices = Object.freeze({
  model: (registry: IAutoMovieCompilerRegistry, host: IServiceHost) =>
    AutoMovieGeometryModel.install(registry, host.providers(), AutoMoviePhysicsModelSweep.read),
  parts: installParts,
  environment: (
    registry: IAutoMovieCompilerRegistry,
    { openPartModelQueries, environmentKinds, scopeRegistry, identify, waters }: IServiceHost,
  ) => {
    const envScope: string =
      environmentKinds !== undefined && environmentKinds.size > 0
        ? identify(undefined, undefined, environmentKinds)
        : "";
    const envRegistry: IAutoMovieCompilerRegistry =
      envScope === "" ? registry : scopeRegistry(envScope);
    const bindings = {
      register: envRegistry.register.bind(envRegistry),
      registerWaters(read: IServiceHost.ReadWaters) {
        if (waters) waters.read = read;
      },
    };
    return AutoMovieGeometryEnvironment.install(
      bindings,
      (context, key) => openPartModelQueries(registry).space(context, key),
      (context, key) => openPartModelQueries(registry).partUse(context, key),
      environmentKinds,
      prepareEnvironmentWaves,
    );
  },
  motion: installMotion,
  staging: installStaging,
  film: AutoMovieFilmOperations.install,
});
