import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeGamingChip } from "../../models/props/equipment/AutoMovieArchetypeGamingChip";
import { combine } from "../model-laws/combine";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { GAMING_CHIP } from "./GAMING_CHIP";
import { declareTabletopSites } from "./declareTabletopSites";

/** One plastic chip lying flat on its underside. */
export function createGamingChipArchetype(
  params: AutoMovieArchetypeGamingChip.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeGamingChip.Affordance,
  AutoMovieArchetypeGamingChip.Dimension
> {
  const { diameter, thickness, mass } = GAMING_CHIP;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id ?? "gamingChip",
      name: "gaming chip",
      dimensions: {
        family: "gamingChip",
        values: { diameter, thickness, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { diameter: "m", thickness: "m", mass: "kg" },
      },
      parts: [
        {
          id: "chip",
          shape: {
            type: "cylinder",
            radius: combine([0.5, diameter]),
            height: thickness,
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
      sites: declareTabletopSites("chip", diameter),
      physics: { mass, material: "plastic" },
    }),
  );
}
