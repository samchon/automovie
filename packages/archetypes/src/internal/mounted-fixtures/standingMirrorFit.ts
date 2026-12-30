import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";

type Dimension = AutoMovieArchetypeMirror.Dimension;

/** Allow play on both edges. A post with no stated width takes the panel thickness. */
export function standingMirrorFit(
  post: boolean,
  pivot: boolean,
  play: number,
): readonly IAutoMovieModelConstraint<Dimension>[] {
  return [
    {
      terms: post ? { width: 1, post: -2 } : { width: 1, panel: -2 },
      minimum: { operator: "*", left: 2, right: play },
      open: "minimum",
      reason: "The two posts leave room for a glass between them.",
    },
    ...ROWS,
    ...(pivot ? PIVOT_ROWS : []),
  ];
}

/** What keeps the glass and the feet at a positive size. */
const ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { depth: 1, panel: -1 },
    minimum: 0,
    reason: "The feet reach before and behind the panel.",
  },
  {
    terms: { height: 1, foot: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The panel stands over its feet.",
  },
  {
    terms: { panel: 1, glass: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The glass has a board behind it.",
  },
];

/** What holds for pins at a height of the author's. */
const PIVOT_ROWS: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { pivot: 1, foot: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The panel hangs on pins over its lower edge.",
  },
  {
    terms: { height: 1, pivot: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The panel hangs on pins under its upper edge.",
  },
];
