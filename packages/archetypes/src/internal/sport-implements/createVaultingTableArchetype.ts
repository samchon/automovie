import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { VAULTING_TABLE_BANDS } from "./VAULTING_TABLE_BANDS";
import { VAULTING_TABLE_REFERENCE } from "./VAULTING_TABLE_REFERENCE";
import { VAULTING_TABLE_UNITS } from "./VAULTING_TABLE_UNITS";
import { declareVaultingTable } from "./declareVaultingTable";

type Dimension = AutoMovieArchetypeVaultingTable.Dimension;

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
        limits: authoredLimits<Dimension>(VAULTING_TABLE_UNITS, {
          baseThickness: "The table stands on a base plate.",
          columnDiameter: "A column carries the top.",
          topThickness: "The top is padded.",
          mass: "Weigh the complete table.",
        }),
        constraints: [
          {
            terms: { height: 1, baseThickness: -1, topThickness: -1 },
            minimum: 0,
            reason: "The column stands between the base and the top.",
          },
          {
            terms: { width: 1, columnDiameter: -1 },
            minimum: 0,
            reason: "The base is wider than the column.",
          },
          {
            terms: { topThickness: 1, noseDrop: -1 },
            minimum: 0,
            reason: "The nose curves down within the top.",
          },
          {
            terms: { length: 0.5, noseLength: -1 },
            minimum: 0,
            reason: "The hands come down on a level half at least.",
          },
        ],
        choices: {
          kind: {
            value: params.kind,
            options: {
              men: { bands: VAULTING_TABLE_BANDS.men },
              women: { bands: VAULTING_TABLE_BANDS.women },
            },
          },
        },
      },
      VAULTING_TABLE_REFERENCE,
    ),
    params,
  );
}
