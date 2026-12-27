import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { angleLimit } from "../authored-measures/angleLimit";
import { projected } from "../authored-measures/projected";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { FLOWER_BANDS } from "./FLOWER_BANDS";
import { FLOWER_COLORS } from "./FLOWER_COLORS";
import { FLOWER_PROPORTIONS } from "./FLOWER_PROPORTIONS";
import { FLOWER_UNITS } from "./FLOWER_UNITS";
import { declareFlower } from "./declareFlower";

type Dimension = AutoMovieArchetypeFlower.Dimension;

const MASS_LIMIT: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "kg",
  source:
    "Supply the live oxeye daisy shoot mass in kilograms; Stutz et al. (2018), PLoS ONE 13:e0190705, S1 Data records only dry aboveground biomass.",
};

/** Declare an oxeye daisy, or a flower of its form in the author's sizes. */
export function createFlower(
  params: AutoMovieArchetypeFlower.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeFlower.Affordance, Dimension> {
  const { location, id, source, form: stated, colors, detail, ...sizes } = params;
  const form: AutoMovieArchetypeFlower.IForm = {
    ...FLOWER_PROPORTIONS,
    ...stated,
  };
  return declareFlower(
    {
      family: "flower",
      units: FLOWER_UNITS,
      seed,
      fixed: { ...sizes, tilt: form.tilt },
      limits: {
        mass: MASS_LIMIT,
        tilt: angleLimit<Dimension>(
          0,
          90,
          "The bloom faces between straight up and straight ahead.",
        ),
      },
      choices: {
        source: specimenChoice<Dimension>(source, FLOWER_BANDS, FLOWER_UNITS),
      },
      laws: {
        radius: { operator: "*", left: 0.5, right: { dimension: "bloom" } },
        incline: { operator: "-", left: 90, right: { dimension: "tilt" } },
        rise: projected("radius", "incline"),
      },
      constraints: [
        {
          terms: { height: 1, rise: -1 },
          minimum: 0,
          reason: "The stem rises from the ground to the bloom.",
        },
      ],
    },
    location,
    id,
    form,
    { ...FLOWER_COLORS, ...colors },
    detail,
  );
}
