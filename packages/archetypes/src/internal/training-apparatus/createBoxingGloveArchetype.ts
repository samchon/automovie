import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { BOXING_GLOVE_BANDS } from "./BOXING_GLOVE_BANDS";
import { BOXING_GLOVE_FORM } from "./BOXING_GLOVE_FORM";
import { BOXING_GLOVE_UNITS } from "./BOXING_GLOVE_UNITS";
import { BOXING_GLOVE_WEIGHTS } from "./BOXING_GLOVE_WEIGHTS";
import { declareBoxingGlove } from "./declareBoxingGlove";

/** Declare a boxing glove. */
export function createBoxingGloveArchetype(
  params: AutoMovieArchetypeBoxingGlove.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoxingGlove.Affordance, Dimension> {
  const {
    length, height, width, cuff, mass, cuffShare = BOXING_GLOVE_FORM.cuffShare, thumb, thumbLength,
    swell = BOXING_GLOVE_FORM.swell, bevel = BOXING_GLOVE_FORM.bevel, knuckles = BOXING_GLOVE_FORM.knuckles,
  } = params;
  return declareBoxingGlove(
    {
      family: "boxingGlove",
      units: BOXING_GLOVE_UNITS,
      seed,
      fixed: {
        length,
        height,
        width,
        cuff,
        mass,
        cuffShare,
        thumb,
        thumbLength,
        swell,
        bevel,
        knuckles,
      },
      bands: BOXING_GLOVE_BANDS,
      limits: {
        width: authoredLimit("m", "The fist reaches across the knuckles."),
        cuffShare: {
          ...authoredLimit<Dimension>("", "The cuff lies above the floor the fist lies on."),
          maximum: 1,
        },
        swell: {
          ...authoredLimit<Dimension>("", "The fist swells before its middle."),
          maximum: 0.5,
          open: "both",
        },
        bevel: {
          ...authoredLimit<Dimension>("", "The corners of the padding are cut and leave a part of each side."),
          maximum: 1,
          open: "both",
        },
        knuckles: {
          ...authoredLimit<Dimension>("", "The padding rounds off at the knuckles."),
          maximum: 1,
        },
        thumb: authoredLimit("m", "The thumb has a thickness."),
        thumbLength: authoredLimit("m", "The thumb has a length."),
      },
      laws: {
        thumb: scaled(BOXING_GLOVE_FORM.thumb, quantity<Dimension>("height")),
        thumbLength: scaled(
          BOXING_GLOVE_FORM.thumbLength,
          quantity<Dimension>("length"),
        ),
      },
      constraints: [
        {
          terms: { thumbLength: 1, thumb: -1 },
          minimum: 0,
          reason: "The thumb is longer than it is thick.",
        },
      ],
      choices: {
        weight: modelChoice<Dimension>(
          params.weight,
          BOXING_GLOVE_WEIGHTS,
          BOXING_GLOVE_UNITS,
          {
            mass: "The glove has a mass.",
          },
        ),
      },
    },
    params,
  );
}

type Dimension = AutoMovieArchetypeBoxingGlove.Dimension;
