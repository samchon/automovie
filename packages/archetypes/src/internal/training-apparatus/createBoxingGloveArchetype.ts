import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBoxingGlove } from "../../models/gym/AutoMovieArchetypeBoxingGlove";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { BOXING_GLOVE_BANDS } from "./BOXING_GLOVE_BANDS";
import { BOXING_GLOVE_CUFF } from "./BOXING_GLOVE_CUFF";
import { BOXING_GLOVE_UNITS } from "./BOXING_GLOVE_UNITS";
import { BOXING_GLOVE_WEIGHTS } from "./BOXING_GLOVE_WEIGHTS";
import { declareBoxingGlove } from "./declareBoxingGlove";

type Dimension = AutoMovieArchetypeBoxingGlove.Dimension;

/** Authored thumb where none is stated: shares of the fist's height and length. */
const THUMB: number = 0.35;
const THUMB_LENGTH: number = 0.55;

/**
 * Authored form where none is stated: the full section begins this share of the
 * fist's length from the cuff and ends as far from the knuckles, where the padding
 * rounds off to `KNUCKLES` of it.
 */
const SWELL: number = 0.3;
const KNUCKLES: number = 0.85;

/** Declare a boxing glove. */
export function createBoxingGloveArchetype(
  params: AutoMovieArchetypeBoxingGlove.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBoxingGlove.Affordance, Dimension> {
  const {
    length, height, width, cuff, cuffShare = BOXING_GLOVE_CUFF, thumb, thumbLength,
    swell = SWELL, knuckles = KNUCKLES,
  } = params;
  const { bands, limits } = statedOrPublished<Dimension>(
    BOXING_GLOVE_BANDS, BOXING_GLOVE_UNITS, { length, height, cuff },
  );
  return declareBoxingGlove({
    family: "boxingGlove",
    units: BOXING_GLOVE_UNITS,
    seed,
    fixed: { length, height, width, cuff, cuffShare, thumb, thumbLength, swell, knuckles },
    bands,
    limits: {
      ...limits,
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
      ...(thumb === undefined ? { thumb: scaled(THUMB, quantity<Dimension>("height")) } : {}),
      ...(thumbLength === undefined ? { thumbLength: scaled(THUMB_LENGTH, quantity<Dimension>("length")) } : {}),
    },
    // @todo Waits for geometry's relation between parts: the thumb lies along the fist
    // and above the floor the fist lies on. It replaces these inequalities.
    constraints: [
      { terms: { thumb: 1, height: -1 }, maximum: 0, reason: "The thumb lies above the floor." },
      { terms: { thumbLength: 1, length: -1 }, maximum: 0, reason: "The thumb lies along the fist." },
      { terms: { thumbLength: 1, thumb: -1 }, minimum: 0, reason: "The thumb is longer than it is thick." },
    ],
    choices: {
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
