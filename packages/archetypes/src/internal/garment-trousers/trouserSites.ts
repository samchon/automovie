import type { IAutoMovieGarmentSite } from "@automovie/interface";

import type { AutoMovieArchetypeTrousers as Trousers } from "../../models/garment/AutoMovieArchetypeTrousers";

const SIDES = [
  { side: "left", name: "Left" },
  { side: "right", name: "Right" },
] as const;

/**
 * The places hands touch on trousers: `waistbandFront` beside the centre front,
 * `hemLeft` and `hemRight` in the front of each leg opening, and the mouths
 * `pocketFrontLeft`, `pocketFrontRight`, `pocketBackLeft` and `pocketBackRight`.
 *
 * A front bag hangs down to the fork from the middle of its mouth, and a back
 * bag is as long as the seat is below the waistband.
 *
 * @param waistband The run of the left front's waist that ends at the centre.
 */
export function trouserSites(
  params: Trousers.IParams,
  waistband: string,
): readonly IAutoMovieGarmentSite[] {
  const { rise, band, depth } = params;
  const { front = true, back = true } = params.pockets ?? {};
  return [
    {
      type: "ledge",
      id: "waistbandFront",
      at: { type: "run", piece: "leftFront", run: waistband, from: 1 / 2 },
    },
    ...SIDES.flatMap(({ side, name }): IAutoMovieGarmentSite[] => [
      {
        type: "ledge",
        id: `hem${name}`,
        at: { type: "run", piece: `${side}Front`, run: "hem" },
      },
      ...(front
        ? [true, false].map(
            (positive): IAutoMovieGarmentSite => ({
              type: "socket",
              id: `pocketFront${name}`,
              when: { figure: `${side}.front.wide`, positive },
              depth: rise - (band + depth) / 2,
              at: {
                type: "line",
                piece: `${side}Front`,
                points: [positive ? "pocketSide" : "side.out", "pocketTop"],
              },
            }),
          )
        : []),
      ...(back
        ? [
            {
              type: "socket",
              id: `pocketBack${name}`,
              depth: depth - band,
              at: {
                type: "line",
                piece: `${side}Back`,
                points: ["pocketOuter", "pocketInner"],
              },
            } as const,
          ]
        : []),
    ]),
  ];
}
