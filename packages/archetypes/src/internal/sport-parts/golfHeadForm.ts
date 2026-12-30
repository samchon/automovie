import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** How far the ends of a head draw in from the middle, along it from one end to the other. */
const ENDS: readonly (readonly [at: number, drawn: number])[] = [
  [0, 1],
  [0.04, 0.59],
  [0.12, 0.29],
  [0.25, 0.09],
  [0.4, 0],
  [0.6, 0],
  [0.75, 0.09],
  [0.88, 0.29],
  [0.96, 0.59],
  [1, 1],
];

/**
 * A quarter of the side of a head, from its face to its top: shares of its half depth and half
 * height. A blade has small edges, and a hollow head is round.
 */
const EDGE = {
  hollow: [
    [1, 0.6],
    [0.93, 0.83],
    [0.7, 1],
  ],
  solid: [
    [1, 0.8],
    [0.93, 0.95],
    [0.8, 1],
  ],
} as const;

/** How much of the half height and of the half depth each side of a head loses at its ends. */
const DRAWN = {
  hollow: { foot: 0.22, top: 0.28, back: 0.57 },
  // A forged blade keeps a square toe. Only the bevel cuts into its top edge.
  solid: { foot: 0.2, top: 0.1, back: 0 },
} as const;

/**
 * A head rounded from heel to toe, and a hollow one also toward its back.
 *
 * @param half Half the depth of the head, metres.
 * @param fall Half of how far its face falls back from the sole to the top, metres.
 * @param hollow Whether the back stands off the face, as a driver's does.
 */
export function golfHeadForm(
  half: IStandingBodies.Measure,
  fall: IStandingBodies.Measure,
  hollow: boolean,
): NonNullable<IAutoMoviePartLeaf["drawing"]> {
  const kind = hollow ? "hollow" : "solid";
  const { foot, top, back } = DRAWN[kind];
  const rising = EDGE[kind];
  const side = [
    ...rising,
    ...[...rising].reverse().map(([u, v]) => [-u, v] as const),
    ...rising.map(([u, v]) => [-u, -v] as const),
    ...[...rising].reverse().map(([u, v]) => [u, -v] as const),
  ];
  return {
    type: "finish",
    bodies: [
      {
        form: {
          type: "drawn",
          axis: "z",
          stations: ENDS.map(([at, drawn]) => ({
            at,
            section: {
              type: "polygon",
              points: side.map(([u, v]) => {
                const deep = u < 0 ? M.times(u, M.less(1, M.times(back, drawn))) : u;
                const high = M.times(v, M.less(1, M.times(v < 0 ? foot : top, drawn)));
                // The face leans back by the loft, and so does the back of a blade.
                const lean = hollow ? M.times(0.5, M.plus(deep, 1)) : 1;
                return [
                  [0, M.plus(M.times(deep, half), M.times(M.times(-1, M.times(high, lean)), fall))],
                  high,
                ] as const;
              }),
            },
          })),
        },
      },
    ],
  };
}
