import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";

/** How the surface and the bay fit in the console's sizes. */
export const CONSOLE_FITS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeConsole.Dimension>[] =
  [
    {
      terms: { height: 1, slab: -1 },
      minimum: 0,
      reason: "The end panels stand under the work surface.",
    },
    {
      terms: { depth: 1, reach: -1, sheet: -2 },
      minimum: 0,
      reason: "The bay behind the work surface is hollow.",
    },
  ];
