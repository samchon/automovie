import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { VAULTING_TABLE_BANDS } from "./VAULTING_TABLE_BANDS";
import { VAULTING_TABLE_REFERENCE } from "./VAULTING_TABLE_REFERENCE";
import { VAULTING_TABLE_UNITS } from "./VAULTING_TABLE_UNITS";
import { declareVaultingTable } from "./declareVaultingTable";

/** Declare a vaulting table. */
export function createVaultingTableArchetype(
  params: AutoMovieArchetypeVaultingTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingTable.Affordance,
  Dimension
> {
  return declareVaultingTable(
    withReference<Dimension>(
      {
        family: "vaultingTable",
        units: VAULTING_TABLE_UNITS,
        seed,
        fixed: params,
        bands: params.kind === undefined
          ? {}
          : VAULTING_TABLE_BANDS[params.kind],
        limits: authoredLimits<Dimension>(VAULTING_TABLE_UNITS, {
          height: "The top stands over the floor.",
          length: "The top has a length.",
          width: "The top has a width.",
          baseThickness: "The table stands on a base plate.",
          columnDiameter: "A column carries the top.",
          topThickness: "The top is padded.",
          mass: "Weigh the complete table.",
        }),
        constraints: [
          {
            terms: { topThickness: 1, noseDrop: -1 },
            minimum: 0,
            reason: "The nose curves down within the top.",
          },
          {
            terms: { length: 1, noseLength: -1 },
            minimum: 0,
            reason: "The top is level behind its nose.",
          },
        ],
      },
      VAULTING_TABLE_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeVaultingTable.Dimension;
