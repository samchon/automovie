import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

/** A plate or bar edge worked from the back to the front. */
export function declareFinishCut(input: AutoMovieArchetypeFinish.ICut): AutoMovieArchetypeFinish.Drawing {
  const { unit, stations, round } = input;
  return {
    type: "finish",
    unit,
    bodies: [{
      form: {
        type: "edge",
        stations: stations.map(([at, inset]) =>
          [at, AutoMovieArchetypeMeasure.product([2, inset] as const)] as const),
        ...(round === undefined ? {} : { round: AutoMovieArchetypeMeasure.product([2, round] as const) }),
      },
    }],
  };
}
