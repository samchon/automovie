import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";

/**
 * How the sizes of each kind hold together.
 *
 * @todo Waits for geometry's relation between named parts and sites of a model:
 *   keep apart, lie inside, rest on. Then that relation replaces these rows.
 */
export const BIN_ROWS: Readonly<
  Record<
    AutoMovieArchetypeBin.Kind,
    readonly IAutoMovieModelConstraint<AutoMovieArchetypeBin.Dimension>[]
  >
> = {
  wheelieBin: [
    {
      terms: { overallDepth: 1, depth: -1, bar: -1 },
      minimum: 0,
      reason: "The handle stands behind the body.",
    },
    {
      terms: { width: 1, handle: -1 },
      minimum: 0,
      reason: "The handle's arms start on the body.",
    },
    {
      terms: { handle: 1, bar: -2 },
      minimum: 0,
      reason: "The handle's two arms stand apart.",
    },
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
    {
      terms: { width: 1, wheelWidth: -2, bar: -2 },
      minimum: 0,
      reason: "The axle carries both wheels and its two brackets.",
    },
  ],
  dumpster: [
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
