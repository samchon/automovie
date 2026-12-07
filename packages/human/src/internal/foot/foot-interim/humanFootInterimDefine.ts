import type { IAutoMovieHumanFootInterim } from "@automovie/interface";

import { humanFootInterimPrepare } from "./humanFootInterimPrepare";

/** Explicit original-parent publication preserves the previous public definition contract. */
export function humanFootInterimDefine(
  ...args: IAutoMovieHumanFootInterim.DefineArgs
): IAutoMovieHumanFootInterim.IDefinition {
  const shared: IAutoMovieHumanFootInterim.IPrepared = humanFootInterimPrepare(
    ...args,
  );
  return {
    foot: shared.foot,
    definition: shared.definition(),
    toes: shared.toes,
    diagnostics: shared.diagnostics,
  };
}
