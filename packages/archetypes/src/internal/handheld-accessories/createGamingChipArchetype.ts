import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGamingChip } from "../../models/props/equipment/AutoMovieArchetypeGamingChip";
import { touching } from "../contact-surfaces/touching";
import { declareTabletopSites } from "./declareTabletopSites";

/** One plastic chip lying flat on its underside. */
export function createGamingChipArchetype(
  params: AutoMovieArchetypeGamingChip.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGamingChip.Affordance,
  AutoMovieArchetypeGamingChip.Dimension
> {
  const { diameter, thickness, mass } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "gamingChip",
    name: "gaming chip",
    draw: {
      family: "gamingChip",
      fixed: { diameter, thickness, mass },
      limits: {
        diameter: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured diameter of this specimen.",
        },
        thickness: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured thickness of this specimen.",
        },
        mass: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "Measured mass of this specimen.",
        },
      },
      units: { diameter: "m", thickness: "m", mass: "kg" },
    },
    parts: [
      {
        id: "chip",
        shape: {
          type: "cylinder",
          radius: { operator: "*", left: 0.5, right: { dimension: "diameter" } },
          height: { dimension: "thickness" },
        },
        color: "#2a6db2",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "chip", align: { y: "min" } },
      },
    ],
    sites: touching(declareTabletopSites("chip", { dimension: "diameter" })),
    physics: { mass: { dimension: "mass" }, material: "plastic" },
  };
}
