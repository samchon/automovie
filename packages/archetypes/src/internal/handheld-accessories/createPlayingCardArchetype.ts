import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";
import { PLAYING_CARD } from "./PLAYING_CARD";
import { declareTabletopSites } from "./declareTabletopSites";

/** One face-down paper card lying flat with its long edge along `Z`. */
export function createPlayingCardArchetype(
  params: AutoMovieArchetypePlayingCard.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePlayingCard.Affordance,
  AutoMovieArchetypePlayingCard.Dimension
> {
  const { width, length } = PLAYING_CARD;
  const { thickness, mass } = params;
  return {
    type: "model", location: params.location,
    id: params.id ?? "playingCard",
    name: "playing card",
    draw: {
      family: "playingCard",
      fixed: { width, length, thickness, mass },
      bands: {
        width: { minimum: width, maximum: width, unit: "m", source: "Poker size, 2.5 inches." },
        length: { minimum: length, maximum: length, unit: "m", source: "Poker size, 3.5 inches." },
      },
      limits: {
        thickness: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured thickness of this specimen." },
        mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of this specimen." },
      },
      units: { width: "m", length: "m", thickness: "m", mass: "kg" },
    },
    parts: [
      {
        id: "card",
        shape: { type: "box", width, height: { dimension: "thickness" }, depth: length },
        color: "#b22a2a",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "card", align: { y: "min" } },
      },
    ],
    sites: declareTabletopSites("card", { dimension: "thickness" }),
    physics: { mass: { dimension: "mass" }, material: "paper" },
  };
}
