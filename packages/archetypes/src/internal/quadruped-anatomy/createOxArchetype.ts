import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeOx } from "../../animals/domestic/AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { admitQuadrupedEquipmentFit } from "../quadruped-equipment/admitQuadrupedEquipmentFit";
import { declareQuadrupedEquipment } from "../quadruped-equipment/declareQuadrupedEquipment";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CREATE_COHORT_QUADRUPED_TEMPO } from "../quadruped-placement/CREATE_COHORT_QUADRUPED_TEMPO";
import { refusedArchetypeConstruction } from "../seeded-parameters/refusedArchetypeConstruction";
import { OX_BODY_CONSTRUCTION } from "./OX_BODY_CONSTRUCTION";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_LIMB_SEGMENTS } from "./OX_LIMB_SEGMENTS";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { admitQuadrupedInputs } from "./admitQuadrupedInputs";
import { bandQuadrupedCollar } from "./bandQuadrupedCollar";
import { buildOxBody } from "./buildOxBody";
import { declareOxHead } from "./declareOxHead";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";
import { declareQuadrupedLead } from "./declareQuadrupedLead";
import { nameQuadrupedCollarWidth } from "./nameQuadrupedCollarWidth";
import { ratioQuadrupedMeasure } from "./ratioQuadrupedMeasure";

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
  const errors = admitQuadrupedInputs("ox", {
    mass: params.mass,
    tempo: params.tempo,
    lead,
    equipment,
  });
  if (errors.length > 0) return refusedArchetypeConstruction(errors);
  const neck: number = ratioQuadrupedMeasure(
    withers,
    OX_LIMB_SEGMENTS.withers,
    OX_LIMB_SEGMENTS.neck,
  );
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "ox",
    units: QUADRUPED_UNITS,
    seed,
    fixed: { collarWidth: lead?.width, tempo: params.tempo },
    choices: {
      cohort: {
        options: {
          "kathani-working-bullock": {
            figures: { withersHeight: withers, girth },
            ...bandQuadrupedCollar(CREATE_COHORT_QUADRUPED_TEMPO, lead, neck),
          },
        },
      },
    },
  });
  if (!dimensions.success)
    return {
      ...dimensions,
      errors: nameQuadrupedCollarWidth(dimensions.errors, "lead"),
    };
  const body: AutoMovieArchetypeQuadrupedBody.IBody = buildOxBody();
  if (equipment !== undefined) {
    const unfit = admitQuadrupedEquipmentFit("ox", equipment, {
      body,
      withers,
      girth,
      neck,
      pitch: OX_BODY_CONSTRUCTION.neckPitch,
    });
    if (unfit.length > 0) return refusedArchetypeConstruction(unfit);
  }
  const ofHeight = (share: number): number =>
    sumArchetypeTerms([1, share, withers]);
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
          ofHeight(body.head.radius),
          ofHeight(body.track.shoulders),
        ),
        ...(lead === undefined
          ? []
          : [declareQuadrupedLead(lead, ofHeight(body.neck.radius))]),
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
