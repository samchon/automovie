import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { seatLift } from "./seatLift";

type Dimension = AutoMovieArchetypeSeat.Dimension;
type Constraint = IAutoMovieModelConstraint<Dimension>;

const fits = (
  reason: string,
  terms: Readonly<Partial<Record<Dimension, number>>>,
): Constraint => ({ terms, minimum: 0, reason });

/** A steel tube has a bore. */
const tubed = (part: "column" | "spoke" | "post" | "footrest"): Constraint =>
  fits(`The ${part} is a tube.`, { [part]: 1, tube: -2 });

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

/** What holds a slab up, over the floor. */
const based = (
  base: AutoMovieArchetypeSeat.IForm["base"],
  places: number,
  round: boolean,
  raised: boolean,
): readonly Constraint[] => {
  switch (base) {
    case "legs":
      return legged(places, round);
    case "column":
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
        tubed("column"),
        tubed("spoke"),
      ];
    case "plinth":
      return raised
        ? [
            fits("The back of a hand goes under the lifted edge.", {
              footHeight: 1,
              handRoom: -1,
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
          ];
  }
};

/**
 * How the parts of one seat fit in each other.
 *
 * @param form The parts the seat has.
 * @param places How many sit side by side.
 * @param raised Whether a plinth stands on feet.
 */
export function seatFits(
  form: AutoMovieArchetypeSeat.IForm,
  places: number,
  raised: boolean,
): readonly Constraint[] {
  const round = form.pan === "round";
  const lift = seatLift(form, raised);
  return [
    ...based(form.base, places, round, raised),
    ...(form.arms === "none"
      ? []
      : [
          fits("The arms end before the seat's front edge.", {
            [round ? "seatWidth" : "seatDepth"]: 1,
            armLength: -1,
          }),
        ]),
    ...(form.arms === "posts"
      ? [
          fits("The arms stand over the seat.", { armHeight: 1, panel: -1 }),
          tubed("post"),
        ]
      : []),
    ...(form.arms === "panels" && form.back !== "none"
      ? [
          fits("A sitter fits in the corner between arm and back.", {
            cornerSide: 1,
            cornerGap: -1,
          }),
        ]
      : []),
    ...(form.footrest
      ? [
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
        tubed("footrest"),
      ]
      : []),
    ...(lift === "sides"
      ? [
          fits("The front and the rear grips of a side lie apart.", {
            [round ? "seatWidth" : "seatDepth"]: 1,
            gripOffset: -2,
          }),
        ]
      : lift === undefined
        ? []
        : [
            fits("The left and the right grips lie apart.", {
              seatWidth: places,
              gripOffset: -2,
            }),
          ]),
  ];
}
