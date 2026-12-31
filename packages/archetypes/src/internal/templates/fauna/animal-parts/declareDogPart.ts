import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDog } from "../../../../templates/animals/AutoMovieArchetypeDog";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { DOG_BODY_MEASURES } from "../quadruped-anatomy/DOG_BODY_MEASURES";
import { DOG_SPECIES } from "../quadruped-anatomy/DOG_SPECIES";
import { declareCollarFitting } from "../tack-parts/declareCollarFitting";
import { declareSpeciesPart } from "./declareSpeciesPart";
import { unregisteredAnimalPart } from "./unregisteredAnimalPart";

/** A Husky of one measured cohort, with a collar and a lead where its author states them. */
export function declareDogPart(
  params: AutoMovieArchetypeDog.IPartParams = {},
): IAutoMoviePartAssembly {
  const { cohort = "sled", collar } = params;
  if (!Object.keys(DOG_SPECIES.cohorts).includes(cohort))
    return unregisteredAnimalPart(DOG_SPECIES.family, "cohort", cohort, Object.keys(DOG_SPECIES.cohorts));
  const { eyes, ear, foreCircumference } = DOG_BODY_MEASURES[cohort];
  return declareSpeciesPart({
    row: DOG_SPECIES.cohorts[cohort],
    joints: DOG_SPECIES.joints,
    params,
    massKg: 22,
    material: "skin",
    footMaterial: "skin",
    own: ({ scale }) => ({
      // Upright ears as wide apart as the eyes and as thick as the forefoot is round, each
      // rooted its own radius inside the skull on the line from the poll.
      ears: ({ head, fittings }) => {
        const radius: IStandingBodies.Measure = MEASURE.times(
          MEASURE.over(foreCircumference, MEASURE.times(2, Math.PI)),
          scale,
        );
        fittings.push({
          bindings: {
            eyeOffset: MEASURE.times(0.5, MEASURE.times(eyes, scale)),
            skullRadius: head.radius,
            rootRadius: MEASURE.less(head.radius, radius),
          },
          draw: {
            family: "dogEars",
            units: {
              eyeOffset: "m", skullRadius: "m", rootRadius: "m",
              bearing: "degrees", rootSide: "m", rootHeight: "m",
            },
            laws: {
              bearing: { type: "inclination", run: "skullRadius", rise: "eyeOffset" },
              rootSide: { type: "projection", length: "rootRadius", angle: "bearing", axis: "across" },
              rootHeight: { type: "projection", length: "rootRadius", angle: "bearing", axis: "along" },
            },
          },
        });
        return {
          root: [{ dimension: "rootSide" }, { dimension: "rootHeight" }, 0],
          lean: 0,
          splay: 0,
          solid: { shape: roundRod(MEASURE.times(ear, scale), radius) },
        };
      },
      fittings: (figure) =>
        collar !== undefined ? [declareCollarFitting(figure, collar)] : [],
    }),
  });
}
