import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeDie } from "../../models/props/equipment/AutoMovieArchetypeDie";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { DIE } from "./DIE";
import { declareTabletopSites } from "./declareTabletopSites";

/** A six-sided plastic die resting on one face. */
export function createDieArchetype(
  params: AutoMovieArchetypeDie.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypeDie.Affordance,
  AutoMovieArchetypeDie.Dimension
> {
  const { side, mass } = DIE;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id ?? "die",
      name: "die",
      dimensions: {
        family: "die",
        values: { side, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { side: "m", mass: "kg" },
      },
      parts: [
        {
          id: "cube",
          shape: { type: "box", width: side, height: side, depth: side },
          color: "#f2f0ea",
        },
      ],
      connections: [
        {
          parent: { part: null },
          child: { part: "cube", align: { y: "min" } },
        },
      ],
      sites: declareTabletopSites("cube", side),
      physics: { mass, material: "plastic" },
    }),
  );
}
