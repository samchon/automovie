import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Constraint = IAutoMovieModelConstraint<Dimension>;

const fits = (
  reason: string,
  terms: Readonly<Partial<Record<Dimension, number>>>,
): Constraint => ({ terms, minimum: 0, reason });

/** Four legs under a slab, `across` its places. */
const legged = (across: number, round: boolean): Constraint[] => [
  fits("The legs stand under the seat.", { seatHeight: 1, slab: -1 }),
  fits("The left and the right legs stand apart.", {
    seatWidth: across,
    leg: -2,
  }),
  ...(round
    ? []
    : [
        fits("The front and the rear legs stand apart.", {
          seatDepth: 1,
          leg: -2,
        }),
      ]),
];

const SOFT: readonly Constraint[] = [
  fits("The arms end before the seat's front edge.", {
    seatDepth: 1,
    armLength: -1,
  }),
  fits("A sitter fits in the corner between arm and back.", {
    cornerSide: 1,
    cornerGap: -1,
  }),
];

/**
 * How the parts of one kind of seat fit in each other.
 *
 * @param kind The kind of seat.
 * @param places How many sit side by side.
 * @param raised Whether a sofa stands on feet.
 */
export function seatFits(
  kind: AutoMovieArchetypeSeat.Kind,
  places: number,
  raised: boolean,
): readonly Constraint[] {
  switch (kind) {
    case "dining":
      return legged(places, false);
    case "stool":
      return legged(places, true);
    case "barStool":
      return [
        ...legged(places, true),
        fits("The footrest hangs over the floor.", {
          seatHeight: 1,
          footrestDrop: -1,
          footrest: -0.5,
        }),
        fits("The footrest hangs under the seat.", {
          footrestDrop: 1,
          slab: -1,
          footrest: -0.5,
        }),
        fits("The footrest is a tube.", { footrest: 1, tube: -2 }),
      ];
    case "bench":
    case "backlessBench":
      return [
        ...legged(places, false),
        fits("The front and the rear grips of a side lie apart.", {
          seatDepth: 1,
          gripOffset: -2,
        }),
      ];
    case "armchair":
      return [
        ...legged(places, false),
        ...SOFT,
        fits("The left and the right grips lie apart.", {
          seatWidth: places,
          gripOffset: -2,
        }),
      ];
    case "office":
      return [
        fits("The column stands between the base and the seat.", {
          seatHeight: 1,
          slab: -1,
          hub: -1,
        }),
        fits("The spokes fall from the column to the casters.", {
          hub: 1,
          caster: -1,
        }),
        fits("The arms stand over the seat.", { armHeight: 1, panel: -1 }),
        fits("The arms end before the seat's front edge.", {
          seatDepth: 1,
          armLength: -1,
        }),
        ...(["column", "spoke", "post"] as const).map((round) =>
          fits(`The ${round} is a tube.`, { [round]: 1, tube: -2 }),
        ),
      ];
    case "sofa":
      return [
        ...SOFT,
        ...(raised
          ? [
              fits("The back of a hand goes under the lifted edge.", {
                footHeight: 1,
                handRoom: -1,
              }),
              fits("The left and the right grips lie apart.", {
                seatWidth: places,
                gripOffset: -2,
              }),
              fits("The plinth is hollow between the feet and the seat.", {
                seatHeight: 1,
                footHeight: -1,
                lip: -1,
                slab: -1,
                panel: -2,
              }),
            ]
          : [
              fits("The plinth is hollow under the seat.", {
                seatHeight: 1,
                slab: -1,
                panel: -2,
              }),
            ]),
      ];
  }
}
