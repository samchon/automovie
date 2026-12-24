import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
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
    swell = BOXING_GLOVE_FORM.swell, knuckles = BOXING_GLOVE_FORM.knuckles,
  } = params;
  const { bands, limits } = statedOrPublished<Dimension>(
    BOXING_GLOVE_BANDS,
    BOXING_GLOVE_UNITS,
    { length, height, cuff },
  );
  // A glove of a stated mass is none of the rules' weights.
  const own: boolean = params.weight === undefined && mass !== undefined;
  return declareBoxingGlove({
    family: "boxingGlove",
    units: BOXING_GLOVE_UNITS,
    seed,
    fixed: { length, height, width, cuff, mass, cuffShare, thumb, thumbLength, swell, knuckles },
    bands,
    limits: {
      ...limits,
      ...(own ? { mass: authoredLimit<Dimension>("kg", "The glove has a mass.") } : {}),
      width: authoredLimit("m", "Measured fist width across the knuckles."),
      cuffShare: { ...authoredLimit<Dimension>("", "The cuff lies above the floor the fist lies on."), maximum: 1 },
      swell: {
        ...authoredLimit<Dimension>("", "The fist swells before its middle."), maximum: 0.5, open: "both",
      },
      knuckles: { ...authoredLimit<Dimension>("", "The padding rounds off at the knuckles."), maximum: 1 },
      ...(thumb === undefined ? {} : { thumb: authoredLimit<Dimension>("m", "The thumb has a thickness.") }),
      ...(thumbLength === undefined ? {} : { thumbLength: authoredLimit<Dimension>("m", "The thumb has a length.") }),
    },
    laws: {
      ...(thumb === undefined ? {
        thumb: scaled(BOXING_GLOVE_FORM.thumb, quantity<Dimension>("height")),
      } : {}),
      ...(thumbLength === undefined ? {
        thumbLength: scaled(BOXING_GLOVE_FORM.thumbLength, quantity<Dimension>("length")),
      } : {}),
    },
    constraints: [
      { terms: { thumbLength: 1, length: -1 }, maximum: 0, reason: "The thumb lies along the fist." },
      { terms: { thumbLength: 1, thumb: -1 }, minimum: 0, reason: "The thumb is longer than it is thick." },
    ],
    choices: own ? undefined : {
      weight: {
        value: params.weight,
        options: {
          "8oz": { figures: BOXING_GLOVE_WEIGHTS["8oz"] },
          "10oz": { figures: BOXING_GLOVE_WEIGHTS["10oz"] },
          "12oz": { figures: BOXING_GLOVE_WEIGHTS["12oz"] },
        },
      },
    },
  }, params);
}

type Dimension = AutoMovieArchetypeBoxingGlove.Dimension;
