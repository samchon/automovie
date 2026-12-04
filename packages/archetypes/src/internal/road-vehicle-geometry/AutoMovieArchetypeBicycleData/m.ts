import { AutoMovieArchetypeBand } from "../../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

/**
 * A provisional band in metres from a secondary source.
 */
export function m(
  minimum: number,
  maximum: number,
  source: string,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.of("m", minimum, maximum, source, true);
}
