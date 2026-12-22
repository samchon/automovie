import { AutoMovieArchetypeFrog } from "../../models/animals/wildlife/AutoMovieArchetypeFrog";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeFrog.REFERENCE;
const frog = (
  changes: Partial<Record<AutoMovieArchetypeFrog.Dimension, number>> = {},
) =>
  AutoMovieArchetypeFrog.create({
    location: { file: "src/executable/cases/frogCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a hop needs of the frog. */
export const frogCases: Readonly<Record<string, IArchetypeCase>> = {
  "frog-rest": {
    create: () => frog(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the left hind foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftHindBone3"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the right hind foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightHindBone3"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the left forefoot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftForeBone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the right forefoot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightForeBone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      spanPromise("z", "length", ["trunk", "head"]),
      {
        name: "the trunk's centre stands the hop's leg over the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["trunk"] },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "length" }, times: 0.32 },
      },
      {
        name: "the hind knee is folded ahead of the ankle",
        read: {
          type: "distance",
          from: { parts: ["leftHindBone3"], align: { z: "min" } },
          to: { parts: ["leftHindBone1"], align: { z: "max" } },
          along: "z",
        },
        least: { read: { type: "dimension", id: "length" }, times: 0.2 },
      },
    ],
  },
  "frog-without-mass": {
    create: () => frog({ mass: 0 }),
    refused: "The frog weighs something.",
  },
};
