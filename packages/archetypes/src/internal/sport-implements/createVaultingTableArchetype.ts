import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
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
      takeStatedSizes<Dimension>({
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
        choices: {
          kind: {
            value: params.kind,
            options: {
              men: { bands: VAULTING_TABLE_BANDS.men },
              women: { bands: VAULTING_TABLE_BANDS.women },
            },
          },
        },
      }),
      VAULTING_TABLE_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeVaultingTable.Dimension;
