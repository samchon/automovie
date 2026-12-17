import type {
  IAutoMovieActionCall,
  IAutoMovieActionSynthesizer,
  IAutoMovieMotion,
} from "@automovie/interface";

import type { IShotSynthesisTable } from "./IShotSynthesisTable";

/**
 * Read a shot's prepared synthesis as a synthesizer: an action's motion for an
 * actor it names, or null for any other actor, as an injected synthesizer
 * answers an actor it does not perform.
 */
export function readShotSynthesis(
  table: IShotSynthesisTable,
): IAutoMovieActionSynthesizer {
  return (
    action: IAutoMovieActionCall,
    actor: string,
  ): IAutoMovieMotion | null =>
    table.get(action)?.get(actor) ?? null;
}
