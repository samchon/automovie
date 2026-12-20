import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeBanknote } from "../../models/props/equipment/AutoMovieArchetypeBanknote";
import { BANKNOTE } from "./BANKNOTE";
import { declareTabletopSites } from "./declareTabletopSites";

/** One banknote lying flat on its underside, its long side along `X`. */
export function createBanknoteArchetype(
  params: AutoMovieArchetypeBanknote.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBanknote.Affordance,
  AutoMovieArchetypeBanknote.Dimension
> {
  const { length, width, thickness, mass } = BANKNOTE;
  return {
    type: "model", location: params.location,
    id: params.id ?? "banknote",
    name: "banknote",
    draw: {
      family: "banknote",
      fixed: { length, width, thickness, mass },
      bands: {
        length: { minimum: length, maximum: length, unit: "m", source: "US one-dollar bill length." },
        width: { minimum: width, maximum: width, unit: "m", source: "US one-dollar bill width." },
        thickness: { minimum: thickness, maximum: thickness, unit: "m", source: "US one-dollar bill stock." },
        mass: { minimum: mass, maximum: mass, unit: "kg", source: "US one-dollar bill nominal mass." },
      },
      units: { length: "m", width: "m", thickness: "m", mass: "kg" },
    },
    parts: [
      {
        id: "note",
        shape: { type: "box", width: length, height: { dimension: "thickness" }, depth: width },
        color: "#7f9b72",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "note", align: { y: "min" } },
      },
    ],
    sites: declareTabletopSites("note", { dimension: "thickness" }),
    physics: { mass: { dimension: "mass" }, material: "paper" },
  };
}
