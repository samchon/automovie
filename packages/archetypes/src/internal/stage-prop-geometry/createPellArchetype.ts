import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { PELL_UNITS } from "./PELL_UNITS";
import { declarePell } from "./declarePell";

type Dimension = AutoMovieArchetypePell.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

/** Declare a pell. */
export function createPellArchetype(
  params: AutoMovieArchetypePell.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePell.Affordance, Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.height !== undefined) fixed.height = params.height;
  if (params.diameter !== undefined) fixed.diameter = params.diameter;
  if (params.mass !== undefined) fixed.mass = params.mass;
  return declarePell(params.location, params.id, {
    family: "pell",
    units: PELL_UNITS,
    seed,
    fixed,
    limits: {
      height: positiveLimit("m", "Author-supplied pell height"),
      diameter: positiveLimit("m", "Author-supplied pell diameter"),
      mass: positiveLimit("kg", "Author-supplied pell mass"),
    },
  });
}
