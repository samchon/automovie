import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { CAMEL_COLORS } from "../quadruped-anatomy/CAMEL_COLORS";
import { CAMEL_HUMPS } from "../quadruped-anatomy/CAMEL_HUMPS";
import { CAMEL_SPECIES } from "../quadruped-anatomy/CAMEL_SPECIES";
import { declareCollarFitting } from "../tack-parts/declareCollarFitting";
import { declarePackFrameFitting } from "../tack-parts/declarePackFrameFitting";
import { ANIMAL_FLESH_DENSITY } from "./ANIMAL_FLESH_DENSITY";
import { declareSpeciesPart } from "./declareSpeciesPart";
import { unregisteredAnimalPart } from "./unregisteredAnimalPart";

/** A camel of one measured cohort, with round humps on its back. */
export function declareCamelPart(
  params: AutoMovieArchetypeCamel.IPartParams = {},
): IAutoMoviePartAssembly {
  const {
    cohort = "mauritanian-adult-female",
    humps = CAMEL_HUMPS,
    equipment,
    lead,
  } = params;
  if (!Object.keys(CAMEL_SPECIES.cohorts).includes(cohort))
    return unregisteredAnimalPart(CAMEL_SPECIES.family, "cohort", cohort, Object.keys(CAMEL_SPECIES.cohorts));
  return declareSpeciesPart({
    row: CAMEL_SPECIES.cohorts[cohort],
    joints: CAMEL_SPECIES.joints,
    params,
    massKg: 450,
    material: "skin",
    footMaterial: "skin",
    own: ({ withers }) => ({
      fittings: (figure) => [
        {
          on: {
            trunk: {
              solids: Object.fromEntries(
                humps.map(
                  ({ radius, behind, rise = 0, color }, k): [string, IStandingBodies.Solid] => [
                    k === 0 ? "hump" : `hump${k + 1}`,
                    {
                      shape: { type: "sphere", radius: MEASURE.times(radius, withers) },
                      at: [
                        0,
                        MEASURE.plus(figure.back, MEASURE.times(rise, withers)),
                        MEASURE.times(MEASURE.times(-1, behind), figure.barrel.trunk),
                      ],
                      material: "skin",
                      color: color ?? params.colors?.coat ?? CAMEL_COLORS.coat,
                      weight: { type: "density", kgPerM3: ANIMAL_FLESH_DENSITY },
                    },
                  ],
                ),
              ),
            },
          },
        },
        ...(equipment?.pack !== undefined
          ? [
              declarePackFrameFitting(
                figure,
                equipment.pack,
                equipment.colors,
                humps.reduce<IStandingBodies.Measure>(
                  (top, { radius, rise = 0 }) => ({
                    operator: "max",
                    left: top,
                    right: {
                      operator: "*",
                      left: { operator: "+", left: rise, right: radius },
                      right: withers,
                    },
                  }),
                  0,
                ),
              ),
            ]
          : []),
        ...(lead !== undefined ? [declareCollarFitting(figure, lead)] : []),
      ],
    }),
  });
}
