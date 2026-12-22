import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePell } from "../../models/weapons/AutoMovieArchetypePell";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { PELL_UNITS } from "./PELL_UNITS";
import { declarePell } from "./declarePell";

type Dimension = AutoMovieArchetypePell.Dimension;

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
      height: authoredLimit("m", "Author-supplied pell height"),
      diameter: authoredLimit("m", "Author-supplied pell diameter"),
      mass: authoredLimit("kg", "Author-supplied pell mass"),
    },
  });
}
