import { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { spanPromise } from "./internal/spanPromise";

const FILE = "src/executable/cases/hatStyleCases.ts";

const beanie = (height: number) =>
  AutoMovieArchetypeHat.create({
    location: { file: FILE, line: 11, column: 3 },
    style: "beanie",
    depth: 0.176,
    height,
    thickness: 0.004,
    cuffHeight: 0.05,
    mass: 0.08,
  });

/** What the brimmed hat, baseball cap and beanie promise. */
export const hatStyleCases: Readonly<Record<string, IArchetypeCase>> = {
  "hat-brimHat": {
    create: () =>
      AutoMovieArchetypeHat.create({
        location: { file: FILE, line: 25, column: 7 },
        width: 0.32,
        height: 0.11,
        depth: 0.176,
        thickness: 0.003,
        mass: 0.14,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height"),
      facingPromise("hold", "x", 180),
      facingPromise("leftBrim", "x", 0),
      facingPromise("frontBrim", "z", 0),
    ],
  },
  "hat-baseballCap": {
    create: () =>
      AutoMovieArchetypeHat.create({
        location: { file: FILE, line: 44, column: 7 },
        style: "baseballCap",
        depth: 0.176,
        height: 0.11,
        thickness: 0.003,
        visorLength: 0.07,
        mass: 0.09,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height", ["crown"]),
      {
        name: "the visor's pinch stands its length before the crown",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "frontBrim" },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "visorLength" },
          plus: { read: { type: "dimension", id: "depth" }, times: 0.5 },
        },
      },
      {
        name: "the visor arches from its sides up to its middle",
        read: {
          type: "distance",
          from: { site: "leftBrim" },
          to: { site: "frontBrim" },
          along: "y",
        },
        least: 0.005,
      },
      facingPromise("frontBrim", "z", 0),
    ],
  },
  "hat-beanie": {
    create: () => beanie(0.19),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height"),
      spanPromise("y", "cuffHeight", ["cuff"]),
      facingPromise("band", "y", 180),
    ],
  },
  "hat-beanie-cuff-as-tall-as-the-hat": {
    create: () => beanie(0.05),
    refused: true,
  },
};
