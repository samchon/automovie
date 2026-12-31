import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

/** A box whose twelve edges are rounded while its faces stay flat. */
export function declareFinishEased(input: AutoMovieArchetypeFinish.IEased): AutoMovieArchetypeFinish.Drawing {
  const { edge, corner, along } = input;
  return {
    type: "finish",
    bodies: [{
      form: {
        type: "block",
        unit: "shortest",
        edge: AutoMovieArchetypeMeasure.product([2, edge] as const),
        corner: AutoMovieArchetypeMeasure.product([2, corner ?? edge] as const),
        axis: along ?? "y",
      },
    }],
  };
}
