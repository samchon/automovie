import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * A diameter band from a rule's circumference limits, metres.
 */
export function roundBallBuildData(
  minimum: number,
  maximum: number,
  source: string,
  provisional: boolean = false,
): IAutoMovieArchetypeBand {
  return AutoMovieArchetypeBand.metres(
    minimum / Math.PI,
    maximum / Math.PI,
    source,
    provisional,
  );
}
