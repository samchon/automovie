import { AutoMovieHumanModel } from "@automovie/human";
import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { IServiceHost } from "./IServiceHost";
import { coreProviders } from "./coreProviders";

/** The session supplies the part queries because a scoped registry cannot read snapshots. */
export function modelProviders(
  openPartModelQueries: IServiceHost["openPartModelQueries"],
  factories?: AutoMovieHumanModel.IFactories,
  scopeFactoryRegistry?: (
    registry: IAutoMovieCompilerRegistry,
  ) => IAutoMovieCompilerRegistry,
): readonly IAutoMovieCompilerModelProvider[] {
  const human: IAutoMovieCompilerModelProvider = AutoMovieHumanModel.provider(factories);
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
    ...coreProviders(openPartModelQueries, AutoMovieHumanModel.measureWearer),
  ];
}
