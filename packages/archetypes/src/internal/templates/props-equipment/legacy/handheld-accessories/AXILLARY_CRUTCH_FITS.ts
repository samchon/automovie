import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeAxillaryCrutch } from "../../../../../templates/props/AutoMovieArchetypeAxillaryCrutch";

/** The rails support the pad and straddle the full handgrip. */
export const AXILLARY_CRUTCH_FITS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeAxillaryCrutch.Dimension>[] = [
  {
    terms: { padWidth: 1, gripLength: -1, diameter: -2 },
    minimum: 0,
    reason: "The frontRail reaches beyond the pad. Its width must cover the grip and both rails.",
  },
  {
    terms: { gripHeight: 1, railHeight: -1, gripDiameter: -0.5 },
    minimum: 0,
    reason: "The handgrip enters the fork below the straight portions of the rails.",
  },
  {
    terms: { length: 1, padHeight: -1, gripHeight: -1, gripDiameter: -0.5 },
    minimum: 0,
    reason: "The handgrip enters the underside of the pad.",
  },
];
