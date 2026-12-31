import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { Measure } from "./Measure";

const GOLF_ENDS: readonly (readonly [at: number, drawn: number])[] = [
  [0, 1], [0.04, 0.59], [0.12, 0.29], [0.25, 0.09], [0.4, 0],
  [0.6, 0], [0.75, 0.09], [0.88, 0.29], [0.96, 0.59], [1, 1],
];

const GOLF_EDGE = {
  hollow: [[1, 0.6], [0.93, 0.83], [0.7, 1]],
  solid: [[1, 0.8], [0.93, 0.95], [0.8, 1]],
} as const;

const GOLF_DRAWN = {
  hollow: { foot: 0.22, top: 0.28, back: 0.57 },
  solid: { foot: 0.2, top: 0.1, back: 0 },
} as const;

/** Drawn golf club head rounded from heel to toe with lofted face slant. */
export function golfHeadForm(
  half: Measure,
  fall: Measure,
  hollow: boolean,
): NonNullable<IAutoMoviePartLeaf["drawing"]> {
  const kind = hollow ? "hollow" : "solid";
  const { foot, top, back } = GOLF_DRAWN[kind];
  const rising = GOLF_EDGE[kind];
  const side = [
    ...rising,
    ...[...rising].reverse().map(([u, v]) => [-u, v] as const),
    ...rising.map(([u, v]) => [-u, -v] as const),
    ...[...rising].reverse().map(([u, v]) => [u, -v] as const),
  ];
  return {
    type: "finish",
    bodies: [{
      form: {
        type: "drawn",
        axis: "z",
        stations: GOLF_ENDS.map(([at, drawn]) => ({
          at,
          section: {
            type: "polygon",
            points: side.map(([u, v]) => {
              const deep = u < 0
                ? AutoMovieArchetypeMeasure.product([u, AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.product([back, drawn]))])
                : u;
              const high = AutoMovieArchetypeMeasure.product([v, AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.product([v < 0 ? foot : top, drawn]))]);
              const lean = hollow
                ? AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([deep, 1])])
                : 1;
              return [
                [0, AutoMovieArchetypeMeasure.sum([
                  AutoMovieArchetypeMeasure.product([deep, half]),
                  AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.product([high, lean])]), fall]),
                ])],
                high,
              ] as const;
            }),
          },
        })),
      },
    }],
  };
}
