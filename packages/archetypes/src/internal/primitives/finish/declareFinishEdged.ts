import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

/** A rectangular block whose edges are worked between straight stations. */
export function declareFinishEdged(input: AutoMovieArchetypeFinish.IEdged): AutoMovieArchetypeFinish.Drawing {
  const { along, unit, corner, stations } = input;
  return {
    type: "finish",
    unit,
    bodies: [{
      form: {
        type: "drawn",
        axis: along,
        stations: stations.map(([at, inset, rise]) => {
          const half = inset === 0
            ? 1
            : [1, AutoMovieArchetypeMeasure.product([-2, inset] as const)] as const;
          return {
            at: rise === undefined || rise === 0
              ? at
              : [at, AutoMovieArchetypeMeasure.product([2, rise] as const)] as const,
            section: {
              type: "rectangle" as const,
              half: [half, half] as const,
              round: AutoMovieArchetypeMeasure.product([2, corner] as const),
            },
          };
        }),
      },
    }],
  };
}
