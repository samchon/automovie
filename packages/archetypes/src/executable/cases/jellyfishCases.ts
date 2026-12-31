import { AutoMovieArchetypeJellyfish } from "../../templates/animals/AutoMovieArchetypeJellyfish";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeJellyfish.REFERENCE;
const jellyfish = (
  changes: AutoMovieArchetypeJellyfish.IPartParams = {},
) =>
  AutoMovieArchetypeJellyfish.part({
    bellDiameter: REFERENCE.bellDiameter,
    bellHeight: REFERENCE.bellHeight,
    bellWall: REFERENCE.bellWall,
    tentacleLength: REFERENCE.tentacleLength,
    massKg: REFERENCE.mass,
    build: AutoMovieArchetypeJellyfish.BUILD,
    ...changes,
  });

/** What a pulse needs of the jellyfish. */
export const jellyfishCases: Readonly<Record<string, IArchetypeCase>> = {
  "jellyfish-rest": {
    create: () => jellyfish(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "bellDiameter", ["bell"]),
      {
        name: "the bell leads by its height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["bell"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "bellHeight" } },
      },
      {
        name: "the tentacles trail by their length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["thread1Link4"], align: { z: "min" } },
          along: "z",
        },
        most: { read: { type: "dimension", id: "tentacleLength" }, times: -0.99 },
      },
      {
        name: "the first tentacle hangs from the left margin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["thread1"] },
          along: "x",
        },
        least: 0.05,
      },
    ],
  },
  "jellyfish-tentacle-spread": {
    create: () => jellyfish(),
    state: { tentacle1Link3: [60, 0, 0] },
    promises: [
      {
        name: "the half of a tentacle behind its third joint swings outward",
        read: {
          type: "distance",
          from: { parts: ["thread1Link2"] },
          to: { parts: ["thread1Link4"] },
          along: "x",
        },
        least: { read: { type: "dimension", id: "tentacleLength" }, times: 0.25 },
      },
    ],
  },
  "jellyfish-first-tentacle-drawn-in": {
    create: () => jellyfish({ build: { pulse: 0.5 } }),
    state: { contraction: 1 },
    promises: [
      travelPromise("margin1"),
      {
        name: "a margin closed by half brings the first link of its tentacle inward by half the margin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["thread1"] },
          along: "x",
        },
        equals:
          0.375 * 0.5 * (REFERENCE.bellDiameter - REFERENCE.bellWall) +
          0.125 *
            AutoMovieArchetypeJellyfish.BUILD.tentacleSpread *
            (0.5 * REFERENCE.bellDiameter),
      },
    ],
  },
  "jellyfish-of-24-tentacles": {
    create: () =>
      jellyfish({ build: { tentacles: 24, tentacleLinks: 2, arms: 0 } }),
    promises: [
      MASS_PROMISE,
      {
        name: "the seventh tentacle hangs from the top of the margin",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["thread7"] },
          along: "y",
        },
        least: 0.05,
      },
    ],
  },
  "jellyfish-wall-as-thick-as-the-bell": {
    create: () => jellyfish({ bellHeight: 0.01 }),
    faults: "The bell is hollow under its top.",
  },
};
