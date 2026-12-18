import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { VAULTING_TABLE_BANDS } from "./VAULTING_TABLE_BANDS";
import { VAULTING_TABLE_UNITS } from "./VAULTING_TABLE_UNITS";
import { declareVaultingTable } from "./declareVaultingTable";

/** Draw and compile a vaulting table. */
export function createVaultingTableArchetype(
  params: AutoMovieArchetypeVaultingTable.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeVaultingTable.Affordance,
  AutoMovieArchetypeVaultingTable.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeVaultingTable.Dimension,
    { kind: AutoMovieArchetypeVaultingTable.Kind }
  >({
    family: "vaultingTable",
    units: VAULTING_TABLE_UNITS,
    seed,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareVaultingTable(dimensions.value, params.id),
  );
}
