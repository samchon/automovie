import { AutoMovieArchetypeCrab } from "../../models/animals/aquatic/AutoMovieArchetypeCrab";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeCrab.REFERENCE;
const crab = (
  changes: Partial<Record<AutoMovieArchetypeCrab.Dimension, number>> = {},
) =>
  AutoMovieArchetypeCrab.create({
    location: { file: "src/executable/cases/crabCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a walk needs of the crab. */
export const crabCases: Readonly<Record<string, IArchetypeCase>> = {
  "crab-rest": {
    create: () => crab(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      spanPromise("x", "width", ["shell"]),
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
        name: "the shell is held clear of the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["shell"], align: { y: "min" } },
          along: "y",
        },
        least: { read: { type: "dimension", id: "width" }, times: 0.1 },
      },
      {
        name: "the left feet are on +X",
        read: {
          type: "distance",
          from: { parts: ["rightLeg2Bone2"] },
          to: { parts: ["leftLeg2Bone2"] },
          along: "x",
        },
        least: { read: { type: "dimension", id: "width" } },
      },
    ],
  },
  "crab-without-mass": {
    create: () => crab({ mass: 0 }),
    refused: "The crab weighs something.",
  },
};
