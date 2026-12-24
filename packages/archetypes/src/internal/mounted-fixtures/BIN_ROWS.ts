import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";

/**
 * How each kind's side view divides its lengths. What the parts keep from one
 * another, each kind's own relations state.
 */
export const BIN_ROWS: Readonly<
  Record<
    AutoMovieArchetypeBin.Kind,
    readonly IAutoMovieModelConstraint<AutoMovieArchetypeBin.Dimension>[]
  >
> = {
  wheelieBin: [

    {
      terms: { depth: 1, wheel: -1, wall: -4 },
      minimum: 0,
      reason: "The body stands on the ground ahead of its wheels.",
    },
    {
      terms: { height: 1, wheel: -1, wall: -4 },
      minimum: 0,
      reason: "The body holds something above its wheels.",
    },

  ],
  dumpster: [
    {
      terms: { width: 1, pocketWidth: -2, wall: -4 },
      minimum: 0,
      reason: "The body stands between its two fork pockets.",
    },
    {
      terms: { depth: 1, baseDepth: -1 },
      minimum: 0,
      reason: "The body is no deeper at its base than at its lid.",
    },
    {
      terms: { baseDepth: 1, wall: -4 },
      minimum: 0,
      reason: "The base is hollow.",
    },
    {
      terms: { top: 1, height: -1 },
      minimum: 0,
      reason: "The lid sheds rain toward the front.",
    },
  ],
};
