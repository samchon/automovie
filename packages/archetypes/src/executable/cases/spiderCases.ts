import { AutoMovieArchetypeSpider } from "../../models/animals/wildlife/AutoMovieArchetypeSpider";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const REFERENCE = AutoMovieArchetypeSpider.REFERENCE;
const spider = (
  changes: Partial<Record<AutoMovieArchetypeSpider.Dimension, number>> = {},
) =>
  AutoMovieArchetypeSpider.create({
    location: { file: "src/executable/cases/spiderCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a walk needs of the spider. */
export const spiderCases: Readonly<Record<string, IArchetypeCase>> = {
  "spider-rest": {
    create: () => spider(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the left front foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg1Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the right front foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightLeg1Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the left hind foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg4Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the right hind foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightLeg4Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the knees stand over the back",
        read: {
          type: "distance",
          from: { parts: ["abdomen"], align: { y: "max" } },
          to: { parts: ["leftLeg2Bone1"], align: { y: "max" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the front feet are ahead of the hind feet",
        read: {
          type: "distance",
          from: { parts: ["leftLeg4Bone2"] },
          to: { parts: ["leftLeg1Bone2"] },
          along: "z",
        },
        least: { read: { type: "dimension", id: "length" } },
      },
    ],
  },
  "spider-without-mass": {
    create: () => spider({ mass: 0 }),
    refused: "The spider weighs something.",
  },
};
