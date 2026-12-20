import { BARBELL_DISC } from "./BARBELL_DISC";
import { BARBELL_SLEEVE } from "./BARBELL_SLEEVE";
import { BARBELL_SHOULDER } from "./BARBELL_SHOULDER";
import { BARBELL_BETWEEN } from "./BARBELL_BETWEEN";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { BARBELL_BANDS } from "./BARBELL_BANDS";
import { BARBELL_UNITS } from "./BARBELL_UNITS";
import { declareBarbell } from "./declareBarbell";

/** Declare a weightlifting barbell. */
export function createBarbellArchetype(
  params: AutoMovieArchetypeBarbell.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarbell.Affordance,
  AutoMovieArchetypeBarbell.Dimension
> {
  return declareBarbell({
    family: "barbell",
    units: BARBELL_UNITS,
    seed,
    fixed: {
      length: params.length, diameter: params.diameter, mass: params.mass,
      hand: params.hand, load: params.load, grip: params.grip, stack: params.stack, disc: params.disc,
    },
    limits: {
      grip: { minimum: 0, maximum: BARBELL_BETWEEN, open: "both", required: true, unit: "m", source: "Grip centres between the collars." },
      hand: { minimum: 0, maximum: "grip", open: "both", required: true, unit: "m", source: "Two separate hand spans." },
      load: { minimum: 0, maximum: null, required: true, unit: "kg", source: "Weighed load per sleeve." },
      ...(params.load === 0 ? {
        stack: { minimum: 0, maximum: 0, unit: "m", source: "Empty sleeve." },
        disc: { minimum: 0, maximum: 0, unit: "m", source: "Empty sleeve." },
      } as const : {
        stack: { minimum: 0, maximum: null, open: "minimum", required: true, unit: "m", source: "Total stack thickness." },
        disc: { minimum: BARBELL_SLEEVE, maximum: BARBELL_DISC, open: "minimum", required: true, unit: "m", source: "Disc spanning the sleeve within the IWF diameter." },
      } as const),
    },
    constraints: [
      { terms: { grip: 1, hand: 1 }, maximum: BARBELL_BETWEEN, reason: "Both hands must fit inside the collars." },
      ...(params.load === 0 ? [] : [{
        terms: { stack: 2, length: -1 }, maximum: -BARBELL_BETWEEN - 2 * BARBELL_SHOULDER,
        reason: "Both stacks must fit beyond the inner collars and within the sleeve ends.",
      }]),
    ],
    choices: {
      kind: {
        value: params.kind,
        options: {
          mens: { bands: BARBELL_BANDS.mens },
          womens: { bands: BARBELL_BANDS.womens },
        },
      },
    },
  }, params);
}
