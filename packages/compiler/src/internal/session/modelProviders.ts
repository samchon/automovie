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
): readonly IAutoMovieCompilerModelProvider[] {
  return [
    AutoMovieHumanModel.provider(AutoMoviePhysicsGarment, factories),
    partModelProvider(openPartModelQueries),
  ];
}
