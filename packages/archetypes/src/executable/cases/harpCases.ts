import { AutoMovieArchetypeHarp } from "../../models/music/AutoMovieArchetypeHarp";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const REFERENCE = AutoMovieArchetypeHarp.REFERENCE;
const harp = (
  changes: Partial<Omit<AutoMovieArchetypeHarp.IParams, "location">> = {},
) =>
  AutoMovieArchetypeHarp.create({
    location: { file: "src/executable/cases/harpCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a harpist needs of the harp. */
export const harpCases: Readonly<Record<string, IArchetypeCase>> = {
  "harp-rest": {
    create: () => harp(),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "a string stands upright",
        read: { type: "angle", from: { site: "string60", axis: "x" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the lowest string is longer than the highest",
        read: { type: "size", site: "string48", of: "length" },
        least: { read: { type: "size", site: "string84", of: "length" }, times: 2 },
      },
      {
        name: "the highest string is nearest the player",
        read: {
          type: "distance",
          from: { site: "string48" },
          to: { site: "string84" },
          along: "z",
        },
        most: 0,
      },
      {
        name: "the box leans on the shoulder at its stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "shoulder" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "shoulderHeight" } },
      },
    ],
  },
  "harp-tuned": {
    create: () => harp(),
    state: { pin60: 90 },
    promises: [
      {
        name: "a turned pin stays at the head of its string",
        read: { type: "gap", from: ["string60Pin"], to: ["string60"] },
        most: 0.001,
      },
    ],
  },
  "harp-with-a-straight-neck": {
    create: () => harp({ build: { neck: [] } }),
    promises: [
      {
        name: "the neck stands no higher than the pillar's top and half its width",
        read: { type: "distance", from: { at: {} }, to: { parts: ["neck"], align: { y: "max" } }, along: "y" },
        equals: REFERENCE.height + REFERENCE.neckWidth / 2,
        within: 1e-6,
      },
    ],
  },
  "harp-shoulder-over-the-pillar": {
    create: () => harp({ shoulderHeight: 1.2 }),
    faults: "The neck does not climb toward the player.",
  },
  "harp-of-its-author": {
    create: () => harp({
      height: 1.6, depth: 0.7, shoulderHeight: 1.05, boxWidth: 0.32, mass: 14,
      build: {
        pitches: [36, 38, 40, 41, 43, 45, 47, 48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84],
        row: { from: 0.08, to: 0.92 },
      },
    }),
    promises: [
      MASS_PROMISE,
      RESTING_PROMISE,
      {
        name: "the added lowest string stands on the soundboard",
        read: { type: "gap", from: ["string36"], to: ["soundBoard"] },
        equals: 0,
        within: 0.001,
      },
      {
        name: "a string passes the neck at its side",
        read: { type: "gap", from: ["string60"], to: ["neck"] },
        least: 0.002,
      },
      {
        name: "a finger fits between neighbouring strings",
        read: { type: "gap", from: ["string60"], to: ["string62"] },
        least: 0.012,
      },
    ],
  },
  "harp-strings-against-the-neck": {
    create: () => harp({ build: { pins: { aside: 0, thick: 0.1, out: 0.4 } } }),
    faults: "enters",
  },
};
