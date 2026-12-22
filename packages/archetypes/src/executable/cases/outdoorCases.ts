import { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeFlower } from "../../models/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import type { IArchetypeCase } from "./IArchetypeCase";

/** Fire rings, tents and flowers. */
export const outdoorCases: Readonly<Record<string, IArchetypeCase>> = {
  "fire-ring-campground": {
    create: () =>
      AutoMovieArchetypeFireRing.create({
        location: { file: "src/executable/cases/outdoorCases.ts", line: 10, column: 7 },
        kind: "campground",
      }),
    promises: [
      {
        name: "the rim stands on the top edge of the wall",
        read: {
          type: "distance",
          from: { parts: null, align: { y: "min" } },
          to: { site: "rim" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
        within: 1e-9,
      },
      {
        name: "the fire is at the centre of the ring",
        read: {
          type: "distance",
          from: { site: "fire" },
          to: { at: {} },
        },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "tent-relief-family-doors": {
    create: () =>
      AutoMovieArchetypeTent.create(
        {
          location: { file: "src/executable/cases/outdoorCases.ts", line: 39, column: 7 },
          kind: "reliefFamily",
        },
        1,
      ),
    promises: [
      {
        name: "the outer doors stand at the two ends of the vestibules",
        read: {
          type: "distance",
          from: { site: "backDoor" },
          to: { site: "frontDoor" },
          along: "z",
        },
        equals: { read: { type: "extent", along: "z" } },
        within: 1e-9,
      },
    ],
  },
  "flower-stem-bends": {
    create: () =>
      AutoMovieArchetypeFlower.create(
        {
          location: {
            file: "src/executable/cases/outdoorCases.ts",
            line: 63,
            column: 7,
          },
          mass: 0.00213,
        },
        1,
      ),
    state: { stem: 30 },
    promises: [
      {
        name: "a positive turn of the stem leans the bloom toward +Z",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["disc"] },
          along: "z",
        },
        least: { read: { type: "dimension", id: "height" }, times: 0.4 },
      },
    ],
  },
};
