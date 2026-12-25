import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { modelChoice } from "../authored-measures/modelChoice";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { SLED_MODELS } from "./SLED_MODELS";
import { SLED_UNITS } from "./SLED_UNITS";
import { declareSled } from "./declareSled";

type Dimension = AutoMovieArchetypeSled.Dimension;

/** Declare a push sled. */
export function createSledArchetype(
  params: AutoMovieArchetypeSled.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSled.Affordance, Dimension> {
  const { id, location, colors, model, ...fixed } = params;
  return declareSled({
    family: "sled",
    units: SLED_UNITS,
    seed,
    fixed,
    limits: authoredLimits<Dimension>(SLED_UNITS, {
      spacing: "The poles stand apart.",
      base: "The base has a height.",
      pole: "A pole is a round bar.",
      poleInset: "A pole stands on the base, in from its back edge.",
      hand: "A hand takes a length of each pole.",
      poleMass: "A pole is weighed.",
    }),
    // Where the author does not say, half a pole's thickness of the base shows behind it.
    laws: { poleInset: scaled(1, quantity<Dimension>("pole")) },
    constraints: [
      { terms: { mass: 1, poleMass: -2 }, minimum: 0, reason: "The poles are a part of the sled's weight." },
    ],
    choices: {
      model: modelChoice<Dimension>(model, SLED_MODELS, SLED_UNITS, {
        length: "The base has a length.",
        width: "The base has a width.",
        height: "The poles stand above the floor.",
        mass: "The empty sled is weighed.",
      }),
    },
  }, { id, location, colors });
}
