import type {
  IAutoMovieConstructionProfile,
  IAutoMovieConstructionProfileSource,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";

export function admitConstructionProfileTopology(
  definition: IAutoMovieConstructionProfile,
  source: IAutoMovieConstructionProfileSource,
): void {
  for (const loop of definition.loops)
    for (const piece of loop.pieces) {
      const curve: IAutoMovieConstructionProfileSource.ICurve | undefined =
        source.curves.get(piece.source);
      if (curve?.period !== undefined && curve.period <= 0)
        throw new AutoMovieEngineLoftAdmissionError(
          `Original piece ${piece.id} has no positive declared period.`,
        );
    }
}
