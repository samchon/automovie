import type { IAutoMovieViewChain } from "@automovie/interface";

import { AutoMovieEngineViewChain } from "../../../../geometry/AutoMovieEngineViewChain";
import type { Reader } from "../Reader";
import { need } from "../need";

/** Admit the jet reader of field inputs. */
export function reader(input: IAutoMovieViewChain.IFieldInput): Reader {
  return need(AutoMovieEngineViewChain.jets(input));
}
