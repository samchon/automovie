import type { IAutoMovieArchetypeError, IAutoMovieValidation } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCostumeHelmet } from "../../weapons/AutoMovieArchetypeCostumeHelmet";
import { COSTUME_HELMET_KINDS } from "./COSTUME_HELMET_KINDS";
import { buildCostumeConstruction } from "./buildCostumeConstruction";
import { helmetArmourCells } from "./helmetArmourCells";

/** Worn helmet costume. */
export function createCostumeHelmetArchetype(
  params: AutoMovieArchetypeCostumeHelmet.IParams,
  seed?: number,
): IAutoMovieValidation<
  AutoMovieArchetype<
    AutoMovieArchetypeCostumeHelmet.Affordance,
    AutoMovieArchetypeCostumeHelmet.Dimension
  >,
  IAutoMovieArchetypeError
> {
  const kind: AutoMovieArchetypeCostumeHelmet.Kind = params.kind;
  if (!COSTUME_HELMET_KINDS.includes(kind))
    return {
      success: false,
      errors: [{
        domain: "archetype",
        kind: "parameter",
        severity: "error",
        archetype: "armour",
        axis: "kind",
        path: "kind",
        value: kind,
        feasible: { kind: "alternatives", values: COSTUME_HELMET_KINDS },
        expected: "A catalogued helmet form.",
        reason: "The kind does not identify a helmet profile.",
        fix: "Choose an open, closed or brimmed helmet.",
      }],
    };
  return buildCostumeConstruction(kind, params, seed, helmetArmourCells);
}
