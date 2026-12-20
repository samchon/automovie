import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { VAULTING_TABLE_BANDS } from "./VAULTING_TABLE_BANDS";
import { VAULTING_TABLE_UNITS } from "./VAULTING_TABLE_UNITS";
import { declareVaultingTable } from "./declareVaultingTable";

/** Declare a vaulting table. */
export function createVaultingTableArchetype(
  params: AutoMovieArchetypeVaultingTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingTable.Affordance,
  AutoMovieArchetypeVaultingTable.Dimension
> {
  return declareVaultingTable({
    family: "vaultingTable",
    units: VAULTING_TABLE_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          men: { bands: VAULTING_TABLE_BANDS.men },
          women: { bands: VAULTING_TABLE_BANDS.women },
        },
      },
    },
  }, params);
}
