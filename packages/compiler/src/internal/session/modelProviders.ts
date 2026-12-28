import { AutoMovieHumanModel } from "@automovie/human";
import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";
import { AutoMoviePhysicsGarment } from "@automovie/physics";

import type { IPartModelQueries } from "./part-model/IPartModelQueries";
import { partModelProvider } from "./part-model/partModelProvider";
import { registerPartModelQueries } from "./part-model/registerPartModelQueries";

/** Bind the installed providers to one session's optional implementations. */
export function modelProviders(
  factories?: AutoMovieHumanModel.IFactories,
  openPartModelQueries: (
    registry: IAutoMovieCompilerRegistry,
  ) => IPartModelQueries = registerPartModelQueries,
  scopeFactoryRegistry?: (
    registry: IAutoMovieCompilerRegistry,
  ) => IAutoMovieCompilerRegistry,
): readonly IAutoMovieCompilerModelProvider[] {
  const human: IAutoMovieCompilerModelProvider = AutoMovieHumanModel.provider(
    AutoMoviePhysicsGarment,
    factories,
  );
  const scopedHuman: IAutoMovieCompilerModelProvider =
    scopeFactoryRegistry === undefined
      ? human
      : {
          get products() {
            return human.products;
          },
          get archives() {
            return human.archives ?? [];
          },
          install: (
            registry: IAutoMovieCompilerRegistry,
            host?: IAutoMovieCompilerModelProvider.IHost,
          ) => human.install(scopeFactoryRegistry(registry), host),
        };
  return [
    scopedHuman,
    partModelProvider(openPartModelQueries),
  ];
}
