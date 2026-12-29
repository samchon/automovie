import { AutoMovieFilmOperations } from "@automovie/film";
import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryModel,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import { installMotion } from "../placed-continuity/installMotion";
import { installStaging } from "../staging/installStaging";
import type { IServiceHost } from "./IServiceHost";
import type { IServices } from "./IServices";
import { modelProviders } from "./modelProviders";
import { installParts } from "./part-model/installParts";

/** Installation functions only. The session owns every registration and binding. */
export const productionServices: IServices = Object.freeze({
  model: (
    registry: IAutoMovieCompilerRegistry,
    {
      generators,
      modelFactories,
      openPartModelQueries,
      scopeRegistry,
      identify,
    }: IServiceHost,
  ) => {
    const factoryScope: string = identify(undefined, modelFactories);
    const providers = modelProviders(
      modelFactories,
      openPartModelQueries,
      factoryScope === "" ? undefined : () => scopeRegistry(factoryScope),
    );
    const scopedGenerators = generators.map((generator) => {
      const scope: string = identify([generator]);
      if (scope === "") return generator;
      return {
        get products() {
          return generator.products;
        },
        get archives() {
          return generator.archives ?? [];
        },
        install: (
          _registry: IAutoMovieCompilerRegistry,
          host?: IAutoMovieCompilerModelProvider.IHost,
        ) => generator.install(scopeRegistry(scope), host),
      };
    });
    return AutoMovieGeometryModel.install(registry, [
      ...providers,
      ...scopedGenerators,
    ]);
  },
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
    );
  },
  motion: installMotion,
  staging: installStaging,
  film: AutoMovieFilmOperations.install,
});
