import { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import type { IArchetypeCase } from "./IArchetypeCase";

/**
 * A deck with a toprail at 1 m, two lower rails, and stanchions at most 1.5 m
 * apart, as ISO 5480 reads: the lowest opening 230 mm, the upper ones 380 mm.
 */
export const deckCases: Readonly<Record<string, IArchetypeCase>> = {
  "deck-4-by-1.4": {
    create: () =>
      AutoMovieArchetypeDeck.create({
        location: { file: "src/executable/cases/deckCases.ts", line: 10, column: 7 },
        length: 4,
        beam: 1.4,
        plate: 0.02,
      }),
    promises: [
      {
        name: "the stanchions stand evenly, a third of 4 m apart, so no bay passes 1.5 m",
        read: {
          type: "distance",
          from: { parts: ["stanchion-left-0"] },
          to: { parts: ["stanchion-left-1"] },
          along: "z",
        },
        equals: 4 / 3,
        within: 1e-12,
      },
      {
        name: "the lowest rail's underside leaves an opening of 230 mm above the deck",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rail-left-1"], align: { y: "min" } },
          along: "y",
        },
        equals: 0.23,
        within: 1e-12,
      },
      {
        name: "the opening between the two lower rails is at most 380 mm",
        read: { type: "gap", from: ["rail-left-1"], to: ["rail-left-2"] },
        most: 0.38,
      },
    ],
  },
  "deck-3-by-1.4": {
    create: () =>
      AutoMovieArchetypeDeck.create({
        location: { file: "src/executable/cases/deckCases.ts", line: 47, column: 7 },
        length: 3,
        beam: 1.4,
        plate: 0.02,
      }),
    promises: [
      {
        name: "a deck of exactly two spacings sets three stanchions 1.5 m apart",
        read: {
          type: "distance",
          from: { parts: ["stanchion-left-0"] },
          to: { parts: ["stanchion-left-1"] },
          along: "z",
        },
        equals: 1.5,
        within: 1e-12,
      },
    ],
  },
};
