import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";

type Constraint = IAutoMovieModelConstraint<AutoMovieArchetypeTable.Dimension>;

const SUPPORTED: readonly Constraint[] = [
  {
    terms: { height: 1, top: -1 },
    minimum: 0,
    reason: "Something stands under the top.",
  },
  {
    terms: { depth: 1, perchDepth: -1 },
    minimum: 0,
    reason: "A person perches on the top.",
  },
];

/** How a top and what carries it fit in each other. */
export function tableFits(
  support: AutoMovieArchetypeTable.IForm["support"],
): readonly Constraint[] {
  switch (support) {
    case "legs":
      return [
        ...SUPPORTED,
        {
          terms: { depth: 1, legInset: -2, gripOffset: -2 },
          minimum: 0,
          reason: "The front and the rear grips of a side lie between its legs.",
        },
      ];
    case "base":
      return [
        ...SUPPORTED,
        {
          terms: { depth: 1, knee: -1, panel: -2 },
          minimum: 0,
          reason: "The base is hollow behind the knee room.",
        },
        {
          terms: { length: 1, panel: -2 },
          minimum: 0,
          reason: "The base is hollow between its ends.",
        },
      ];
    case "pedestals":
      return [
        ...SUPPORTED,
        {
          terms: { pedestalWidth: 1, panel: -2 },
          minimum: 0,
          reason: "A pedestal is hollow across.",
        },
        {
          terms: { pedestalDepth: 1, panel: -2 },
          minimum: 0,
          reason: "A pedestal is hollow from front to back.",
        },
        {
          terms: { depth: 1, pedestalDepth: -1, gripInset: -2 },
          minimum: 0,
          reason: "The grips lie on edges that reach past the pedestals.",
        },
        {
          terms: { length: 1, gripOffset: -2 },
          minimum: 0,
          reason: "The left and the right grips lie apart.",
        },
      ];
  }
}
