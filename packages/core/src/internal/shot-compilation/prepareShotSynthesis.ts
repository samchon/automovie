import type {
  IAutoMovieActionCall,
  IAutoMovieActionSynthesizer,
} from "@automovie/interface";

import type { IShotSynthesisTable } from "./IShotSynthesisTable";
import { synthesizeShotAction } from "./synthesizeShotAction";

/**
 * Synthesize every performed action of an admitted shot once, in authored
 * order: every action but `frame`, which a camera performs without a clip.
 */
export function prepareShotSynthesis(
  actions: readonly IAutoMovieActionCall[],
  synthesize: IAutoMovieActionSynthesizer,
): IShotSynthesisTable {
  const table: IShotSynthesisTable = new Map();
  for (const action of actions)
    if (action.verb !== "frame")
      synthesizeShotAction(table, action, synthesize);
  return table;
}
