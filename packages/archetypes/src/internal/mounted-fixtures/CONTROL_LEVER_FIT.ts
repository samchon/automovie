import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";

type Dimension = AutoMovieArchetypeControl.Dimension;

const ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { length: 1, hub: -0.5, knob: -0.5 },
    minimum: 0,
    reason: "The knob lies beyond the hub.",
  },
];

/** The arm rises from the panel and places its knob beyond the hub. */
export const CONTROL_LEVER_FIT = {
  rise: {
    required: true,
    unit: "degrees",
    minimum: 0,
    maximum: 90,
    open: "maximum",
    source: "The arm leans off the panel, less than straight out.",
  },
  constraints: ROWS,
} as const;
