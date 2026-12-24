import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGamingChip } from "../../models/props/equipment/AutoMovieArchetypeGamingChip";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { touching } from "../contact-surfaces/touching";
import { GAMING_CHIP_COLORS } from "./GAMING_CHIP_COLORS";
import { declareTabletopSites } from "./declareTabletopSites";

/** One plastic chip lying flat on its underside. */
export function createGamingChipArchetype(
  params: AutoMovieArchetypeGamingChip.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGamingChip.Affordance,
  AutoMovieArchetypeGamingChip.Dimension
> {
  const { diameter, thickness, mass } = params;
  const colors = { ...GAMING_CHIP_COLORS, ...params.colors };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "gamingChip",
    name: "gaming chip",
    draw: {
      family: "gamingChip",
      fixed: { diameter, thickness, mass },
      limits: {
        diameter: authoredLimit("m", "Measured diameter of this specimen."),
        thickness: authoredLimit("m", "Measured thickness of this specimen."),
        mass: authoredLimit("kg", "Measured mass of this specimen."),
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
        color: colors.chip,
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
