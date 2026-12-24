import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { BARBELL_BANDS } from "./BARBELL_BANDS";
import { BARBELL_BETWEEN } from "./BARBELL_BETWEEN";
import { BARBELL_SHOULDER } from "./BARBELL_SHOULDER";
import { BARBELL_SLEEVE } from "./BARBELL_SLEEVE";
import { BARBELL_UNITS } from "./BARBELL_UNITS";
import { declareBarbell } from "./declareBarbell";

/**
 * Declare a weightlifting barbell.
 *
 * The rules' bar stands for every size of the bar that the author leaves out.
 */
export function createBarbellArchetype(
  params: AutoMovieArchetypeBarbell.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarbell.Affordance,
  AutoMovieArchetypeBarbell.Dimension
> {
  return declareBarbell(withReference<AutoMovieArchetypeBarbell.Dimension>({
    family: "barbell",
    units: BARBELL_UNITS,
    seed,
    fixed: {
      length: params.length, diameter: params.diameter, mass: params.mass,
      hand: params.hand, load: params.load, grip: params.grip, stack: params.stack, disc: params.disc,
      between: params.between, shoulder: params.shoulder, sleeve: params.sleeve,
    },
    limits: {
      grip: { minimum: 0, maximum: "between", open: "both", required: true, unit: "m", source: "Grip centres between the collars." },
      hand: { minimum: 0, maximum: "grip", open: "both", required: true, unit: "m", source: "Two separate hand spans." },
      load: { minimum: 0, maximum: null, required: true, unit: "kg", source: "Weighed load per sleeve." },
      ...(params.load === 0 ? {
        stack: { minimum: 0, maximum: 0, unit: "m", source: "Empty sleeve." },
        disc: { minimum: 0, maximum: 0, unit: "m", source: "Empty sleeve." },
      } as const : {
        stack: { minimum: 0, maximum: null, open: "minimum", required: true, unit: "m", source: "Total stack thickness." },
        disc: { minimum: "sleeve", maximum: null, open: "minimum", required: true, unit: "m", source: "Disc spanning the sleeve." },
      } as const),
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          mens: statedOrPublished<AutoMovieArchetypeBarbell.Dimension>(BARBELL_BANDS.mens, BARBELL_UNITS, params),
          womens: statedOrPublished<AutoMovieArchetypeBarbell.Dimension>(BARBELL_BANDS.womens, BARBELL_UNITS, params),
        },
      },
    },
  // Both kinds share these three, so the bounds above read a value and not a range.
  }, { between: BARBELL_BETWEEN, shoulder: BARBELL_SHOULDER, sleeve: BARBELL_SLEEVE }), params);
}
