import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePoloMallet } from "../../models/sport/equipment/AutoMovieArchetypePoloMallet";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { POLO_MALLET_REFERENCE } from "./POLO_MALLET_REFERENCE";
import { POLO_MALLET_UNITS } from "./POLO_MALLET_UNITS";
import { declarePoloMallet } from "./declarePoloMallet";

type Dimension = AutoMovieArchetypePoloMallet.Dimension;

/** Declare a polo mallet. */
export function createPoloMalletArchetype(
  params: AutoMovieArchetypePoloMallet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePoloMallet.Affordance,
  Dimension
> {
  return declarePoloMallet(
    withReference<Dimension>(
      {
        family: "poloMallet",
        units: POLO_MALLET_UNITS,
        seed,
        fixed: { ...params, headLean: params.headLean ?? 0 },
        limits: {
          ...authoredLimits<Dimension>(POLO_MALLET_UNITS, {
            length: "The mallet has a length.",
            headLength: "The mallet has a head.",
            headDiameter: "The mallet has a head.",
            caneDiameter: "The mallet has a cane.",
            gripLength: "The mallet has a grip.",
            gripDiameter: "The mallet has a grip.",
            slingHeight: "The wrist passes through the sling.",
            mass: "Weigh the complete mallet.",
          }),
          headLean: ruleLimit(
            "degrees",
            0,
            45,
            "The head lies across the cane, not along it.",
          ),
        },
        constraints: [
          {
            terms: { headLength: 1, headDiameter: -1 },
            minimum: 0,
            reason: "The head is a cigar, longer than it is thick.",
          },
          {
            terms: { headDiameter: 1, caneDiameter: -1 },
            minimum: 0,
            reason: "The cane goes into the head.",
          },
          {
            terms: { gripDiameter: 1, caneDiameter: -1 },
            minimum: 0,
            reason: "The grip is wrapped round the cane.",
          },
          {
            terms: { length: 1, gripLength: -1, headDiameter: -1 },
            minimum: 0,
            reason: "The cane shows between the head and the grip.",
          },
        ],
      },
      POLO_MALLET_REFERENCE,
    ),
    params,
  );
}
