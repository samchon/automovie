import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";

type Dimension = AutoMovieArchetypeMirror.Dimension;

/** The frame surrounds a usable pane and clears the floor. */
export const MIRROR_WALL_FIT: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { width: 1, frame: -2 },
    minimum: 0,
    open: "minimum",
    reason: "The frame leaves a glass to look into.",
  },
  {
    terms: { height: 1, frame: -2 },
    minimum: 0,
    open: "minimum",
    reason: "The frame leaves a glass to look into.",
  },
  {
    terms: { bottom: 1, frame: -1 },
    minimum: 0,
    reason: "The frame hangs above the floor.",
  },
  {
    terms: { offset: 1, glass: -1 },
    minimum: 0,
    reason: "The glass lies within its frame's depth.",
  },
];
