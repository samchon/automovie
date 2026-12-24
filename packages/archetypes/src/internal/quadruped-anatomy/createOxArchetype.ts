import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { CAPRINE_JOINT_ANGLES } from "./CAPRINE_JOINT_ANGLES";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { OX_EARS } from "./OX_EARS";
import { OX_HORNS } from "./OX_HORNS";
import { buildOxBody } from "./buildOxBody";
import { declareOxHead } from "./declareOxHead";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** Kathani surface measurements with explicit limb controls and tack. */
export function createOxArchetype(
  params: AutoMovieArchetypeOx.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  CreateCohortQuadrupedAffordance | "poll" | "horns" | "hind"
> {
  const { withers, girth } = OX_BODY_MEASURES;
  const { horns, ears } = params;
  return declareQuadrupedAnimal<"poll" | "horns" | "hind">({
    ...params, seed, family: "ox", angles: CAPRINE_JOINT_ANGLES, name: "Kathani working ox",
    cohort: "kathani-working-bullock",
    rows: [{
      key: "kathani-working-bullock",
      body: buildOxBody(params.rig), withers, girth, foot: "hoof", ears: true,
      // The stock horns and ears grow with the animal.
      fragments: ({ body, scale }) => [declareOxHead(
        horns === false ? undefined : {
          ...OX_HORNS, length: OX_HORNS.length * scale, radius: OX_HORNS.radius * scale, ...horns,
        },
        body.head.ears !== undefined ? undefined : {
          ...OX_EARS, length: OX_EARS.length * scale, radius: OX_EARS.radius * scale, ...ears,
        },
      )],
    }],
  });
}
