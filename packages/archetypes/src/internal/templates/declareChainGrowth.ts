import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeChain } from "../../templates/AutoMovieArchetypeChain";
import type { IAutoMovieArchetypeMounted } from "../../templates/IAutoMovieArchetypeMounted";
import { mountParts } from "./mountParts";

/** A branch may grow from any earlier branch or terminate in a supplied part. */
export function declareChainGrowth(
  root: AutoMovieArchetypeChain.IRoot,
  branches: Readonly<Record<string, IAutoMovieArchetypeMounted>>,
): IAutoMoviePartAssembly {
  return mountParts(root.base, root.body, branches, root.publish ?? {});
}
