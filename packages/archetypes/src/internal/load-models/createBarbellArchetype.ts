import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBarbell } from "../../models/gym/AutoMovieArchetypeBarbell";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { BARBELL_BANDS } from "./BARBELL_BANDS";
import { BARBELL_RULE } from "./BARBELL_RULE";
import { BARBELL_UNITS } from "./BARBELL_UNITS";
import { declareBarbell } from "./declareBarbell";

/**
 * Declare a weightlifting barbell.
 *
 * A bar of a kind takes from the rules what its author leaves out. Every bar takes
 * its collars and sleeves from them, which both kinds have alike.
 */
export function createBarbellArchetype(
  params: AutoMovieArchetypeBarbell.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBarbell.Affordance,
  AutoMovieArchetypeBarbell.Dimension
> {
  const { kind } = params;
  const loaded = { operator: ">", left: params.load, right: 0 } as const;
  const empty = { operator: "-", left: 1, right: loaded } as const;
  return declareBarbell(withReference<AutoMovieArchetypeBarbell.Dimension>({
    family: "barbell",
    units: BARBELL_UNITS,
    seed,
    fixed: {
      length: params.length, diameter: params.diameter, mass: params.mass,
      hand: params.hand, load: params.load, grip: params.grip, stack: params.stack, disc: params.disc,
      between: params.between, shoulder: params.shoulder, sleeve: params.sleeve, whip: params.whip,
    },
    bands: kind === undefined ? {} : BARBELL_BANDS[kind],
    limits: {
      ...authoredLimits<AutoMovieArchetypeBarbell.Dimension>(BARBELL_UNITS, {
        length: "The bar has a length.",
        diameter: "The hands close round the shaft.",
        mass: "The bar has a weight.",
        between: "The two collars stand apart.",
        shoulder: "A collar has a width.",
        sleeve: "A sleeve is round.",
        ...(params.whip === undefined ? {} : { whip: "The shaft gives under its load." }),
      }),
      grip: { minimum: 0, maximum: "between", open: "both", required: true, unit: "m", source: "The hands hold the shaft between the collars." },
      hand: { minimum: 0, maximum: "grip", open: "both", required: true, unit: "m", source: "The two hands lie beside each other." },
      load: { minimum: 0, maximum: null, required: true, unit: "kg", source: "A sleeve carries discs or nothing." },
    },
    clauses: [
      {
        enabled: empty,
        limits: {
          stack: { minimum: 0, maximum: 0, unit: "m", source: "An empty sleeve has no discs." },
          disc: { minimum: 0, maximum: 0, unit: "m", source: "An empty sleeve has no discs." },
        },
      },
      {
        enabled: loaded,
        limits: {
          stack: { minimum: 0, maximum: null, open: "minimum", required: true, unit: "m", source: "The discs of one side have a thickness." },
          disc: { minimum: "sleeve", maximum: null, open: "minimum", required: true, unit: "m", source: "A disc spanning the sleeve is wider than it." },
        },
      },
    ],
    constraints: [
      { terms: { between: 1, grip: -1, hand: -1 }, minimum: 0, reason: "Each hand closes on the shaft and not on a sleeve." },
    ],
  }, BARBELL_RULE), params, loaded);
}
