import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { authoredLimit } from "../authored-measures/authoredLimit";

type Dimension = AutoMovieArchetypeBin.Dimension;

const lidTravel = (
  maximum: number,
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  required: true,
  minimum: 0,
  maximum,
  open: "minimum",
  unit: "degrees",
  source,
});

/** Limits of the construction sizes that no maker's sheet gives. */
export const BIN_LIMITS: Readonly<
  Record<
    AutoMovieArchetypeBin.Kind,
    Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>
  >
> = {
  wheelieBin: {
    wall: authoredLimit("m", "The body is a shell."),
    bar: authoredLimit("m", "The handle is a round bar."),
    wheelWidth: authoredLimit("m", "A wheel has a tread."),
    lidTravel: lidTravel(180, "The opened lid lies back over the handle."),
  },
  dumpster: {
    wall: authoredLimit("m", "The body is a shell."),
    lidThickness: authoredLimit("m", "The lid is a sheet."),
    lidTravel: lidTravel(270, "The opened lid hangs down behind the back."),
  },
};

/** How the sizes of each kind hold together. */
export const BIN_ROWS: Readonly<
  Record<
    AutoMovieArchetypeBin.Kind,
    readonly IAutoMovieModelConstraint<Dimension>[]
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
