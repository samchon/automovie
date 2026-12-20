import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeDie } from "../../models/props/equipment/AutoMovieArchetypeDie";
import { DIE } from "./DIE";
import { declareTabletopSites } from "./declareTabletopSites";

/** A six-sided plastic die resting on one face. */
export function createDieArchetype(
  params: AutoMovieArchetypeDie.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDie.Affordance,
  AutoMovieArchetypeDie.Dimension
> {
  const { side } = DIE;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "die",
    name: "die",
    draw: {
      family: "die",
      fixed: { mass: params.mass },
      units: { side: "m", mass: "kg" },
      bands: {
        side: { minimum: side, maximum: side, unit: "m", source: "Common 16 mm die (Dice, English Wikipedia)." },
      },
      limits: {
        mass: {
          unit: "kg", minimum: 0, maximum: null, open: "minimum",
          required: true, source: "Weigh the individual die in kilograms.",
        },
      },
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
    physics: { mass: { dimension: "mass" }, material: "plastic" },
  };
}
