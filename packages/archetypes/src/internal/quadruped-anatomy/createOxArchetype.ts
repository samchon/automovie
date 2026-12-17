import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeOx } from "../../animals/domestic/AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { declareQuadrupedEquipment } from "../quadruped-equipment/declareQuadrupedEquipment";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_LIMB_SEGMENTS } from "./OX_LIMB_SEGMENTS";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { bandQuadrupedCollar } from "./bandQuadrupedCollar";
import { buildOxBody } from "./buildOxBody";
import { declareOxHead } from "./declareOxHead";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";
import { declareQuadrupedLead } from "./declareQuadrupedLead";

/** Draw and compile the Kathani working ox with its optional tack. */
export function createOxArchetype(
  params: AutoMovieArchetypeOx.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  CreateCohortQuadrupedAffordance,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const { lead, equipment } = params;
  const { withers, girth } = OX_BODY_MEASURES;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "ox",
    units: QUADRUPED_UNITS,
    seed,
    fixed: { collarWidth: lead?.width },
    choices: {
      cohort: {
        options: {
          "kathani-working-bullock": {
            figures: { withersHeight: withers, girth },
            ...bandQuadrupedCollar(
              lead,
              (OX_LIMB_SEGMENTS.neck * withers) / OX_LIMB_SEGMENTS.withers,
            ),
          },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const body: AutoMovieArchetypeQuadrupedBody.IBody = buildOxBody();
  return AutoMovieArchetype.compile(
    declareQuadrupedAnimal<CreateCohortQuadrupedAffordance>({
      id: params.id,
      name: "Kathani working-ox prototype",
      dimensions: dimensions.value,
      mass: params.mass,
      body,
      foot: "hoof",
      ears: true,
      fragments: [
        declareOxHead(
          body.head.radius * withers,
          body.track.shoulders * withers,
        ),
        ...(lead === undefined
          ? []
          : [declareQuadrupedLead(lead, body.neck.radius * withers)]),
        ...(equipment === undefined
          ? []
          : [
              declareQuadrupedEquipment({
                params: equipment,
                body,
                withers,
                girth,
              }),
            ]),
      ],
    }),
  );
}
