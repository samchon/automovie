import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCamel } from "../../models/animals/wildlife/AutoMovieArchetypeCamel";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { CAMEL_COLORS } from "../quadruped-anatomy/CAMEL_COLORS";
import { CAMEL_HUMPS } from "../quadruped-anatomy/CAMEL_HUMPS";
import { CAMEL_SPECIES } from "../quadruped-anatomy/CAMEL_SPECIES";
import { declareCollarFitting } from "../tack-parts/declareCollarFitting";
import { declarePackFrameFitting } from "../tack-parts/declarePackFrameFitting";
import { ANIMAL_FLESH_DENSITY } from "./ANIMAL_FLESH_DENSITY";
import { declareSpeciesPart } from "./declareSpeciesPart";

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
                      shape: { type: "sphere", radius: M.times(radius, withers) },
                      at: [
                        0,
                        M.plus(figure.back, M.times(rise, withers)),
                        M.times(-behind, figure.barrel.trunk),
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
                M.times(
                  humps.reduce(
                    (top, { radius, rise = 0 }) => Math.max(top, rise + radius),
                    0,
                  ),
                  withers,
                ),
              ),
            ]
          : []),
        ...(lead !== undefined ? [declareCollarFitting(figure, lead)] : []),
      ],
    }),
  });
}
