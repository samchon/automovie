import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { figuresLeft } from "../authored-measures/figuresLeft";
import { SLED_MODELS } from "./SLED_MODELS";
import { SLED_UNITS } from "./SLED_UNITS";
import { declareSled } from "./declareSled";

/** Declare a push sled. */
export function createSledArchetype(
  params: AutoMovieArchetypeSled.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSled.Affordance,
  AutoMovieArchetypeSled.Dimension
> {
  const { id, location, model, ...fixed } = params;
  const options = figuresLeft<AutoMovieArchetypeSled.Model, AutoMovieArchetypeSled.Dimension>(
    SLED_MODELS,
    fixed,
  );
  return declareSled({
    family: "sled",
    units: SLED_UNITS,
    seed,
    fixed,
    limits: {
      ...authoredLimits<AutoMovieArchetypeSled.Dimension>(SLED_UNITS, {
        ...(fixed.length === undefined ? {} : { length: "The base has a length." }),
        ...(fixed.width === undefined ? {} : { width: "The base has a width." }),
        ...(fixed.height === undefined ? {} : { height: "The poles stand above the floor." }),
        ...(fixed.mass === undefined ? {} : { mass: "The empty sled is weighed." }),
      }),
      spacing: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured spacing of the apparatus." },
      base: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured base of the apparatus." },
      pole: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured pole of the apparatus." },
      hand: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured hand of the apparatus." },
      poleMass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured poleMass of the apparatus." },
    },
    constraints: [
      { terms: { mass: 1, poleMass: -2 }, minimum: 0, reason: "The poles are a part of the sled's weight." },
    ],
    choices: options === undefined ? {} : { model: { value: model, options } },
  }, { id, location });
}
