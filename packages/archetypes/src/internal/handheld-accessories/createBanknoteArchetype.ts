import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBanknote } from "../../models/props/equipment/AutoMovieArchetypeBanknote";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { BANKNOTE } from "./BANKNOTE";
import { declareTabletopSites } from "./declareTabletopSites";

/** One banknote lying flat on its underside, its long side along `X`. */
export function createBanknoteArchetype(
  params: AutoMovieArchetypeBanknote.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeBanknote.Affordance,
  AutoMovieArchetypeBanknote.Dimension
> {
  const { length, width, thickness, mass } = BANKNOTE;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id ?? "banknote",
      name: "banknote",
      dimensions: {
        family: "banknote",
        values: { length, width, thickness, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { length: "m", width: "m", thickness: "m", mass: "kg" },
      },
      parts: [
        {
          id: "note",
          shape: { type: "box", width: length, height: thickness, depth: width },
          color: "#7f9b72",
        },
      ],
      connections: [
        {
          parent: { part: null },
          child: { part: "note", align: { y: "min" } },
        },
      ],
      sites: declareTabletopSites("note", thickness),
      physics: { mass, material: "paper" },
    }),
  );
}
