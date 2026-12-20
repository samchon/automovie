import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeSled } from "../../models/gym/AutoMovieArchetypeSled";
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
  return declareSled({
    family: "sled",
    units: SLED_UNITS,
    seed,
    fixed,
    limits: {
      spacing: { required: true, minimum: "pole", maximum: null, open: "minimum", unit: "m", source: "Measured spacing of the apparatus." },
      base: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured base of the apparatus." },
      pole: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured pole of the apparatus." },
      hand: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured hand of the apparatus." },
      poleMass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured poleMass of the apparatus." },
    },
    constraints: [
      { terms: { width: 1, spacing: -1, pole: -1 }, minimum: 0, reason: "Both posts fit on the deck." },
      { terms: { height: 1, base: -1, hand: -1.5 }, minimum: 0, reason: "The grip clears the deck." },
      { terms: { length: 1, pole: -1.5 }, minimum: 0, reason: "The post foot stays on the base." },
    ],
    choices: {
      model: {
        value: model,
        options: {
          Slice: { figures: SLED_MODELS.Slice },
          "Echo Dog": { figures: SLED_MODELS["Echo Dog"] },
        },
      },
    },
  }, { id, location });
}
