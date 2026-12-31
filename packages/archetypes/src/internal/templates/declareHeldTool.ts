import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHeldTool } from "../../templates/mechanisms/AutoMovieArchetypeHeldTool";
import { mountParts } from "./mountParts";

/** A blade and its grip may move together on a link distinct from the handle. */
export function declareHeldTool({
  base, handle, fittings, grips, ends, ...exports
}: AutoMovieArchetypeHeldTool.IInput): IAutoMoviePartAssembly {
  return mountParts(base, handle, fittings, { ...exports, sites: grips }, [{ sites: ends }]);
}
