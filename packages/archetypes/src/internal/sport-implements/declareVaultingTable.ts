import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";

/** A padded top on one column over a heavy base plate. */
export function declareVaultingTable(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeVaultingTable.Dimension>,
  params: AutoMovieArchetypeVaultingTable.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVaultingTable.Affordance,
  AutoMovieArchetypeVaultingTable.Dimension
> {
  const height = { dimension: "height" } as const;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const mass = { dimension: "mass" } as const;
  const steel: string = "#55595f";
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "vaultingTable",
    name: "vaulting table",
    draw,
    parts: [
      {
        id: "base",
        color: steel,
        density: params.frameDensity,
        shape: {
          type: "box",
          width,
          height: params.baseThickness,
          depth: length,
        },
      },
      {
        id: "column",
        color: steel,
        density: params.frameDensity,
        shape: {
          type: "strut",
          radius: params.columnDiameter / 2,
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
          height: params.topThickness,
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
