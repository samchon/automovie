import { AutoMovieArchetypeSquid } from "../../templates/animals/AutoMovieArchetypeSquid";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { travelEndState } from "./internal/travelEndState";
import { travelPromise } from "./internal/travelPromise";

const REFERENCE = AutoMovieArchetypeSquid.REFERENCE;
const squid = (
  changes: AutoMovieArchetypeSquid.IPartParams = {},
) =>
  AutoMovieArchetypeSquid.part({
    mantleLength: REFERENCE.mantleLength,
    mantleDiameter: REFERENCE.mantleDiameter,
    finSpan: REFERENCE.finSpan,
    armLength: REFERENCE.armLength,
    tentacleLength: REFERENCE.tentacleLength,
    massKg: REFERENCE.mass,
    build: AutoMovieArchetypeSquid.BUILD,
    ...changes,
  });

/** What a jet needs of the squid. */
export const squidCases: Readonly<Record<string, IArchetypeCase>> = {
  "squid-rest": {
    create: () => squid(),
    promises: [
      MASS_PROMISE,
      spanPromise("x", "finSpan", ["leftFin", "rightFin"]),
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
      spanPromise("x", "finSpan", ["leftFin", "rightFin"]),
      {
        name: "the fins run from 0.3 of the mantle to its tip",
        read: { type: "extent", along: "z", parts: ["leftFin", "rightFin"] },
        equals: { read: { type: "dimension", id: "mantleLength" }, times: 0.7 },
      },
    ],
  },
  "squid-fins-raised": {
    create: () => squid(),
    state: travelEndState({ leftFin: "travel", rightFin: "travel" }),
    promises: [
      travelPromise("leftFin"),
      travelPromise("rightFin"),
      ...["leftFin", "rightFin"].map((fin) => ({
        name: `the edge of the raised ${fin} is above the mantle's axis`,
        read: {
          type: "distance" as const,
          from: { at: {} },
          to: { parts: [fin], align: { y: "max" as const } },
          along: "y" as const,
        },
        least: { read: { type: "dimension" as const, id: "finSpan" }, times: 0.3 },
      })),
    ],
  },
  "squid-fins-inside-the-mantle": {
    create: () => squid({ finSpan: 0.05 }),
    promises: [MASS_PROMISE],
  },
  "squid-zero-mass-faulty": {
    create: () => squid({ massKg: 0 }),
    faults: true,
  },
};
