import type { IAutoMovieHumanFootInterim } from "@automovie/interface";

import { prepare } from "./prepare";

export function define(
  ...args: IAutoMovieHumanFootInterim.DefineArgs
): IAutoMovieHumanFootInterim.IDefinition {
  const shared: IAutoMovieHumanFootInterim.IPrepared = prepare(...args);
  return {
    foot: shared.foot,
    definition: shared.definition(),
    toes: shared.toes,
    diagnostics: shared.diagnostics,
  };
}
