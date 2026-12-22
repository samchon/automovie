import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeOx } from "../../models/animals/domestic/AutoMovieArchetypeOx";
import { quantity } from "../authored-measures/quantity";
import type { CreateCohortQuadrupedAffordance } from "../quadruped-placement/CreateCohortQuadrupedAffordance";
import { OX_BODY_CONSTRUCTION } from "./OX_BODY_CONSTRUCTION";
import { OX_BODY_MEASURES } from "./OX_BODY_MEASURES";
import { buildOxBody } from "./buildOxBody";
import { declareOxHead } from "./declareOxHead";
import { CAPRINE_JOINT_ANGLES } from "./CAPRINE_JOINT_ANGLES";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** Kathani surface measurements with explicit limb controls and tack. */
export function createOxArchetype(
  params: AutoMovieArchetypeOx.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  CreateCohortQuadrupedAffordance | "poll" | "horns" | "hind"
> {
  const { withers, girth } = OX_BODY_MEASURES;
  const body = buildOxBody(params.rig);
  return declareQuadrupedAnimal<"poll" | "horns" | "hind">({
    ...params, seed, family: "ox", angles: CAPRINE_JOINT_ANGLES, name: "Kathani working ox",
    cohort: "kathani-working-bullock",
    rows: [{
      key: "kathani-working-bullock",
      body, withers, girth, foot: "hoof", ears: true,
      neckLength: params.rig.neck, neckPitch: OX_BODY_CONSTRUCTION.neckPitch,
      fragments: [declareOxHead(0.5 * OX_BODY_MEASURES.headWidth, quantity("limbTrack"))],
    }],
  });
}
