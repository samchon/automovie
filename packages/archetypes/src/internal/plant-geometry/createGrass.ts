import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { GRASS_BANDS } from "./GRASS_BANDS";
import { GRASS_COLORS } from "./GRASS_COLORS";
import { GRASS_PROPORTIONS } from "./GRASS_PROPORTIONS";
import { GRASS_UNITS } from "./GRASS_UNITS";
import { declareGrass } from "./declareGrass";

/** Declare a little bluestem clump, or a bunchgrass of the author's sizes. */
export function createGrass(
  params: AutoMovieArchetypeGrass.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeGrass.Affordance, Dimension> {
  const { location, id, source, form, colors, detail, ...fixed } = params;
  return declareGrass(
    {
      family: "grass",
      units: GRASS_UNITS,
      seed,
      fixed,
      choices: {
        source: specimenChoice<Dimension>(source, GRASS_BANDS, GRASS_UNITS),
      },
    },
    location,
    id,
    { ...GRASS_PROPORTIONS, ...form },
    { ...GRASS_COLORS, ...colors },
    detail,
  );
}

type Dimension = AutoMovieArchetypeGrass.Dimension;
