import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";
import { VAULTING_TABLE_BASE } from "./VAULTING_TABLE_BASE";
import { VAULTING_TABLE_COLUMN } from "./VAULTING_TABLE_COLUMN";
import { VAULTING_TABLE_TOP } from "./VAULTING_TABLE_TOP";

/** A padded top on one column over a heavy base plate. */
export function declareVaultingTable(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeVaultingTable.Dimension,
    { kind: AutoMovieArchetypeVaultingTable.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingTable.Affordance,
  AutoMovieArchetypeVaultingTable.Dimension
> {
  const { height, length, width, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeVaultingTable.Dimension, number>
  >;
  const steel: string = "#55595f";
  return {
    id,
    name: "vaulting table",
    dimensions,
    parts: [
      {
        id: "base",
        color: steel,
        density: 4,
        shape: {
          type: "box",
          width,
          height: VAULTING_TABLE_BASE,
          depth: length,
        },
      },
      {
        id: "column",
        color: steel,
        density: 4,
        shape: {
          type: "strut",
          radius: VAULTING_TABLE_COLUMN / 2,
          from: { part: "base", align: { y: "max" } },
          to: { part: "top", align: { y: "min" } },
        },
      },
      {
        id: "top",
        color: "#2f5d9e",
        shape: {
          type: "box",
          width,
          height: VAULTING_TABLE_TOP,
          depth: length,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "top", align: { y: "max" } },
      },
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "top", align: { y: "max" } },
        width,
        depth: length,
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
