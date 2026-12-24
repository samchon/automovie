import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";

/** How the door, its frame and the hollow behind it fit in the safe. */
export const SAFE_FITS: readonly IAutoMovieModelConstraint<AutoMovieArchetypeSafe.Dimension>[] =
  [
    {
      terms: { width: 1, clearWidth: -1, wall: -2 },
      minimum: 0,
      reason: "The frame stands before the walls on both sides of the door.",
    },
    {
      terms: { height: 1, clearHeight: -1, wall: -2 },
      minimum: 0,
      reason: "The frame stands before the bottom and the roof.",
    },
    {
      terms: { depth: 1, door: -1, wall: -1 },
      minimum: 0,
      reason: "The safe is hollow behind its door.",
    },
    {
      terms: { clearWidth: 1, handleInset: -1, handleLength: -1 },
      minimum: 0,
      reason: "The handle ends before the hinge.",
    },
  ];
