import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePlayingCard } from "../../models/props/equipment/AutoMovieArchetypePlayingCard";
import { readArchetypeOperation } from "../seeded-parameters/readArchetypeOperation";
import { PLAYING_CARD } from "./PLAYING_CARD";
import { declareTabletopSites } from "./declareTabletopSites";

/** One face-down paper card lying flat with its long edge along `Z`. */
export function createPlayingCardArchetype(
  params: AutoMovieArchetypePlayingCard.IParams = {},
): AutoMovieArchetype<
  AutoMovieArchetypePlayingCard.Affordance,
  AutoMovieArchetypePlayingCard.Dimension
> {
  const { width, length, thickness, mass } = PLAYING_CARD;
  return readArchetypeOperation(
    AutoMovieArchetype.compile({
      id: params.id ?? "playingCard",
      name: "playing card",
      dimensions: {
        family: "playingCard",
        values: { width, length, thickness, mass },
        choices: {},
        bands: {},
        figures: {},
        units: { width: "m", length: "m", thickness: "m", mass: "kg" },
      },
      parts: [
        {
          id: "card",
          shape: { type: "box", width, height: thickness, depth: length },
          color: "#b22a2a",
        },
      ],
      connections: [
        {
          parent: { part: null },
          child: { part: "card", align: { y: "min" } },
        },
      ],
      sites: declareTabletopSites("card", thickness),
      physics: { mass, material: "paper" },
    }),
  );
}
