import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDog } from "../../models/animals/domestic/AutoMovieArchetypeDog";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { roundRod } from "../part-templates/roundRod";
import { DOG_BODY_MEASURES } from "../quadruped-anatomy/DOG_BODY_MEASURES";
import { DOG_SPECIES } from "../quadruped-anatomy/DOG_SPECIES";
import { declareCollarFitting } from "../tack-parts/declareCollarFitting";
import { declareSpeciesPart } from "./declareSpeciesPart";

/** A Husky of one measured cohort, with a collar and a lead where its author states them. */
export function declareDogPart(
  params: AutoMovieArchetypeDog.IPartParams = {},
): IAutoMoviePartAssembly {
  const { cohort = "sled", collar } = params;
  const { eyes, ear, foreCircumference } = DOG_BODY_MEASURES[cohort];
  const { CENTIMETRE } = AutoMovieArchetypeUnits;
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
      ears: ({ head }) => {
        const radius: IStandingBodies.Measure = M.times(
          (CENTIMETRE * foreCircumference) / (2 * Math.PI),
          scale,
        );
        const beside: IStandingBodies.Measure = M.times(0.5 * CENTIMETRE * eyes, scale);
        const out: IStandingBodies.Measure = M.over(
          M.less(head.radius, radius),
          M.root(M.plus(M.times(beside, beside), M.times(head.radius, head.radius))),
        );
        return {
          root: [M.times(beside, out), M.times(head.radius, out), 0],
          lean: 0,
          splay: 0,
          solid: { shape: roundRod(M.times(CENTIMETRE * ear, scale), radius) },
        };
      },
      fittings: (figure) =>
        collar !== undefined ? [declareCollarFitting(figure, collar)] : [],
    }),
  });
}
