import { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise }from "./internal/spanPromise";

const FILE = "src/executable/cases/hatStyleCases.ts";

const BRIM_HAT = { width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14 };
const CAP = { depth: 0.176, height: 0.11, thickness: 0.003, visorLength: 0.07, mass: 0.09 };
const BEANIE = { depth: 0.176, height: 0.19, thickness: 0.004, cuffHeight: 0.05, mass: 0.08 };

const brimHat = (changes: Partial<typeof BRIM_HAT> = {}) =>
  AutoMovieArchetypeHat.create({ location: { file: FILE, line: 16, column: 3 }, style: "brimHat", ...BRIM_HAT, ...changes });

const cap = (changes: Partial<typeof CAP> = {}) =>
  AutoMovieArchetypeHat.create({ location: { file: FILE, line: 19, column: 3 }, style: "baseballCap", ...CAP, ...changes });

const beanie = (changes: Partial<typeof BEANIE> = {}) =>
  AutoMovieArchetypeHat.create({ location: { file: FILE, line: 22, column: 3 }, style: "beanie", ...BEANIE, ...changes });

/** What the brimmed hat, baseball cap and beanie promise. */
export const hatStyleCases: Readonly<Record<string, IArchetypeCase>> = {
  "hat-brimHat": {
    create: () => brimHat(),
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
    create: () => cap(),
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
    create: () => beanie(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height"),
      spanPromise("y", "cuffHeight", ["cuff"]),
      facingPromise("band", "y", 180),
    ],
  },
  ...refusalCases(brimHat, {
    "hat-brimHat-crown-all-top": [{ thickness: 0.06 }, "The crown wall lies between brim and top."],
  }),
  ...refusalCases(cap, {
    "hat-baseballCap-without-head-room": [{ depth: 0.011 }, "The crown wall leaves room for a head."],
    "hat-baseballCap-lower-than-its-visor": [{ height: 0.015 }, "The crown rises above the visor."],
  }),
  ...refusalCases(beanie, {
    "hat-beanie-without-head-room": [{ depth: 0.02 }, "The cuff leaves room for a head."],
    "hat-beanie-cuff-as-tall-as-the-hat": [{ height: 0.05 }, "The dome stands above the cuff."],
  }),
};
