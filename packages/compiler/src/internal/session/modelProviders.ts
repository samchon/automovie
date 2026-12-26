import { AutoMovieHumanModel } from "@automovie/human";
import type { IAutoMovieCompilerModelProvider } from "@automovie/interface";
import { AutoMoviePhysicsGarment } from "@automovie/physics";

/** Bind the installed providers to one session's optional implementations. */
export function modelProviders(
  factories?: AutoMovieHumanModel.IFactories,
): readonly IAutoMovieCompilerModelProvider[] {
  return [AutoMovieHumanModel.provider(AutoMoviePhysicsGarment, factories)];
}
