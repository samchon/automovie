import type { IAutoMovieViewChain } from "@automovie/interface";
import { AutoMovieEngineViewChain } from "../../../../geometry/AutoMovieEngineViewChain";

import type { Reader } from "../Reader";
import { need } from "../need";

/*
 * The admitted jet reader of these inputs.
 */
export function reader(input: IAutoMovieViewChain.IFieldInput): Reader {
  return need(AutoMovieEngineViewChain.jets(input));
}
