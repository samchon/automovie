import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";

/** How the glass, the shelves and the two sliding panes fit in the frame. */
export const SHOWCASE_FITS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeShowcase.Dimension>[] =
  [
    {
      terms: { height: 1, base: -1, glass: -1 },
      minimum: 0,
      reason: "The case is hollow between its base and its top.",
    },
    {
      terms: { post: 1, glass: -2, trackGap: -1 },
      minimum: 0,
      reason: "The two panes slide side by side within the posts.",
    },
    {
      terms: { depth: 1, post: -1, glass: -1, shelfDepth: -1 },
      minimum: 0,
      reason: "The shelves end before the panes.",
    },
    {
      terms: { length: 0.5, post: -1, overlap: -0.5 },
      minimum: 0,
      reason: "Each pane has room to slide.",
    },
    {
      terms: {
        length: 0.5,
        post: -1,
        overlap: -0.5,
        slotInset: -1,
        slotWidth: -1,
      },
      minimum: 0,
      reason: "The finger slot is beside the overlap when the case is shut.",
    },
    {
      terms: { height: 1, base: -1, glass: -1, slotHeight: -1 },
      minimum: 0,
      reason: "The finger slot is shorter than its pane.",
    },
  ];
