import type { IAutoMovieCompilerModelProvider } from "@automovie/interface";
import { AutoMoviePhysicsGarment } from "@automovie/physics";

import type { IServiceHost } from "./IServiceHost";
import { dressingProvider } from "./dressing/dressingProvider";
import { partModelProvider } from "./part-model/partModelProvider";

/** General providers shared by both package root compositions. */
export function coreProviders(
  openPartModelQueries: IServiceHost["openPartModelQueries"],
  measure?: Parameters<typeof dressingProvider>[1],
): readonly IAutoMovieCompilerModelProvider[] {
  return [
    partModelProvider(openPartModelQueries),
    dressingProvider(AutoMoviePhysicsGarment, measure),
  ];
}
