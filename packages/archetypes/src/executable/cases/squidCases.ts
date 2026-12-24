import { AutoMovieArchetypeSquid } from "../../models/animals/aquatic/AutoMovieArchetypeSquid";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { spanPromise } from "./internal/spanPromise";

const REFERENCE = AutoMovieArchetypeSquid.REFERENCE;
const squid = (
  changes: Partial<
    Omit<AutoMovieArchetypeSquid.IParams, "location" | "id">
  > = {},
) =>
  AutoMovieArchetypeSquid.create({
    location: { file: "src/executable/cases/squidCases.ts", line: 10, column: 3 },
    ...REFERENCE,
    ...changes,
  });

/** What a jet needs of the squid. */
export const squidCases: Readonly<Record<string, IArchetypeCase>> = {
  "squid-rest": {
    create: () => squid(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "finSpan", ["fins"]),
      {
        name: "the mantle's tip leads by its length",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["mantle"], align: { z: "max" } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "mantleLength" } },
      },
      {
        name: "the tentacles reach farther back than the arms",
        read: {
          type: "distance",
          from: { parts: ["limb1Link4"], align: { z: "min" } },
          to: { parts: ["leftLimbLink6"], align: { z: "min" } },
          along: "z",
        },
        most: -0.05,
      },
      {
        name: "the funnel is under the head",
        read: {
          type: "distance",
          from: { parts: ["head"] },
          to: { parts: ["funnel"] },
          along: "y",
        },
        most: 0,
      },
    ],
  },
  "squid-arm-spread": {
    create: () => squid(),
    state: { arm1: [40, 0, 0] },
    promises: [
      {
        name: "a spread arm carries all its links outward",
        read: {
          type: "distance",
          from: { parts: ["head"] },
          to: { parts: ["limb1Link4"] },
          along: "x",
        },
        least: { read: { type: "dimension", id: "armLength" }, times: 0.5 },
      },
    ],
  },
  "squid-of-another-build": {
    create: () =>
      squid({ build: { arms: 6, armLinks: 2, finRoot: 0.3, finWidest: 0.6 } }),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "finSpan", ["fins"]),
      {
        name: "the fins run from 0.3 of the mantle to its tip",
        read: { type: "extent", along: "z", parts: ["fins"] },
        equals: { read: { type: "dimension", id: "mantleLength" }, times: 0.7 },
      },
    ],
  },
  "squid-fins-inside-the-mantle": {
    create: () => squid({ finSpan: 0.05 }),
    refused: "The fins reach beyond the mantle.",
  },
};
