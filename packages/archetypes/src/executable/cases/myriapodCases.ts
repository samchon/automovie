import { AutoMovieArchetypeMyriapod } from "../../models/animals/wildlife/AutoMovieArchetypeMyriapod";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const REFERENCE = AutoMovieArchetypeMyriapod.REFERENCE;
const myriapod = (
  changes: Partial<
    Omit<AutoMovieArchetypeMyriapod.IParams, "location" | "id">
  > = {},
) =>
  AutoMovieArchetypeMyriapod.create({
    location: { file: "src/executable/cases/myriapodCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a crawl needs of the centipede. */
export const myriapodCases: Readonly<Record<string, IArchetypeCase>> = {
  "myriapod-rest": {
    create: () => myriapod(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the first left foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg1Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the last right foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["rightLeg11Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the body begins at the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body1"], align: { z: "max" } },
          along: "z",
        },
        equals: 0,
      },
      {
        name: "the body ends its length behind the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body12"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" }, times: -1 },
      },
    ],
  },
  "myriapod-tail-bent": {
    create: () => myriapod(),
    state: { segment12: 45 },
    promises: [
      {
        name: "the segments ahead of the bend stay in line",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body11"] },
          along: "x",
        },
        equals: 0,
      },
      {
        name: "the last segment reaches a body's radius beyond the line",
        read: { type: "extent", along: "x", parts: ["body12"], end: "min" },
        most: {
          read: { type: "extent", along: "x", parts: ["body11"], end: "min" },
          times: 2,
        },
      },
    ],
  },
  "myriapod-of-22-segments": {
    create: () => myriapod({ build: { segments: 22 } }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the last left foot is on the floor",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["leftLeg21Bone2"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the body still ends its length behind the origin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["body22"], align: { z: "min" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "length" }, times: -1 },
      },
    ],
  },
  "myriapod-bent-too-far": {
    create: () => myriapod(),
    state: { segment3: 61 },
    refused: true,
  },
  "myriapod-without-mass": {
    create: () => myriapod({ mass: 0 }),
    refused: "The animal weighs something.",
  },
};
