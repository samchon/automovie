import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelBand, IAutoMovieModelLaw } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/** A ball's diameter from its circumference. */
const DIAMETER: IAutoMovieModelLaw<"circumference"> = {
  terms: [{ factor: 1 / Math.PI, powers: { circumference: 1 } }],
};

/**
 * A diameter band from a rule's circumference limits, metres.
 */
export function ballDiameterBand(
  minimum: number,
  maximum: number,
  source: string,
  provisional: boolean = false,
): IAutoMovieModelBand {
  return AutoMovieArchetypeBand.metres(
    AutoMovieCoreModelCompiler.derive(DIAMETER, { circumference: minimum }),
    AutoMovieCoreModelCompiler.derive(DIAMETER, { circumference: maximum }),
    source,
    provisional,
  );
}
