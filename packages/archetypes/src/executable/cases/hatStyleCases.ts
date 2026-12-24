import { AutoMovieArchetypeHat } from "../../models/props/equipment/AutoMovieArchetypeHat";
import { AutoMovieArchetypeWearable } from "../../models/props/equipment/AutoMovieArchetypeWearable";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { OTHER_KIND_REASON } from "./internal/OTHER_KIND_REASON";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { faultyCases } from "./internal/faultyCases";
import { spanPromise } from "./internal/spanPromise";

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

/** A wide sun hat whose crown narrows, past the felt maker's sizes. */
const sunHat = (
  changes: Partial<typeof BRIM_HAT & { sizes: "published" | "specimen" }> = {},
) =>
  AutoMovieArchetypeHat.create({
    location: { file: FILE, line: 28, column: 3 },
    style: "brimHat",
    sizes: "specimen",
    width: 0.5,
    height: 0.09,
    depth: 0.18,
    thickness: 0.004,
    mass: 0.11,
    build: { taper: 0.8, pinch: 0.04 },
    ...changes,
  });

/** A child's cap with a short flat visor of three stations on either side. */
const childCap = (
  build: Partial<AutoMovieArchetypeHat.ICapBuild> = {},
) =>
  AutoMovieArchetypeHat.create({
    location: { file: FILE, line: 45, column: 3 },
    style: "baseballCap",
    depth: 0.16,
    height: 0.1,
    thickness: 0.002,
    visorLength: 0.05,
    mass: 0.05,
    build: {
      side: 0.4,
      arch: 0,
      outline: [
        { turn: 15, reach: 0.9, rise: 0 },
        { turn: 30, reach: 0.5, rise: 0 },
        { turn: 45, reach: 0.1, rise: 0 },
      ],
      pinch: 1,
      ...build,
    },
  });

/** A thick, low beanie with a tall cuff pinched at its middle. */
const lowBeanie = () =>
  AutoMovieArchetypeHat.create({
    location: { file: FILE, line: 69, column: 3 },
    style: "beanie",
    depth: 0.19,
    height: 0.15,
    thickness: 0.006,
    cuffHeight: 0.07,
    mass: 0.12,
    build: { lip: 0.5 },
  });

/** The visor is sewn to the crown's straight side. */
const SEWN: IArchetypePromise = {
  name: "the visor meets the crown's side",
  read: { type: "gap", from: ["visor"], to: ["side"] },
  most: 1e-9,
};

/** What the brimmed hat, baseball cap and beanie promise. */
export const hatStyleCases: Readonly<Record<string, IArchetypeCase>> = {
  "hat-brimHat-of-an-own-size": {
    create: () => sunHat(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "width", ["brim"]),
      spanPromise("y", "height"),
      partReaches("crown", "x", "max", 0.09),
      partReaches("top", "x", "max", 0.072),
      ...placedAt("hold", { x: -0.21, y: 0.002, z: 0 }),
      ...placedAt("leftBrim", { x: 0.21, y: 0.002, z: 0 }),
      ...placedAt("frontBrim", { x: 0, y: 0.002, z: 0.21 }),
      ...placedAt("wear", { x: 0, y: 0.086, z: 0 }),
    ],
  },
  "hat-brimHat-by-its-head-and-its-brim": {
    create: () =>
      AutoMovieArchetypeHat.create({
        location: { file: FILE, line: 110, column: 7 },
        style: "brimHat",
        headRound: 0.2 * Math.PI,
        brim: 0.07,
        height: 0.11,
        thickness: 0.003,
        mass: 0.14,
      }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("crown", "x", "max", 0.1),
      partReaches("brim", "x", "max", 0.17),
    ],
  },
  "hat-baseballCap-of-an-own-cut": {
    create: () => childCap(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      SEWN,
      spanPromise("x", "depth", ["side"]),
      partReaches("side", "y", "max", 0.04),
      partReaches("crown", "y", "max", 0.1),
      partReaches("visor", "y", "max", 0.002),
      partReaches("visor", "z", "max", 0.13),
      // Half the visor's length before the crown, 30 degrees round from its front.
      ...placedAt("leftBrim", { x: 0.0525, y: 0.001, z: 0.105 * Math.cos(Math.PI / 6) }),
      ...placedAt("hold", { x: -0.0525, y: 0.001, z: 0.105 * Math.cos(Math.PI / 6) }),
      facingPromise("leftBrim", "x", 60),
      facingPromise("hold", "x", 120),
      facingPromise("frontBrim", "z", 0),
    ],
  },
  "hat-beanie-of-an-own-size": {
    create: () => lowBeanie(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("y", "height"),
      spanPromise("x", "depth", ["cuff"]),
      partReaches("crown", "x", "max", 0.089),
      ...placedAt("hold", { x: -0.089, y: 0.035, z: 0 }),
      ...placedAt("leftBrim", { x: 0.089, y: 0.035, z: 0 }),
      ...placedAt("frontBrim", { x: 0, y: 0.035, z: 0.089 }),
      facingPromise("hold", "y", 180),
      facingPromise("leftBrim", "y", 180),
      facingPromise("frontBrim", "y", 180),
    ],
  },
  ...faultyCases(sunHat, {
    "hat-brimHat-of-an-own-size-called-published": [
      { sizes: "published" },
      AutoMovieArchetypeWearable.BANDS.hat.brim!.source,
    ],
    "hat-brimHat-for-a-smaller-head-called-published": [
      { sizes: "published", width: 0.3, depth: 0.16, height: 0.1 },
      AutoMovieArchetypeWearable.BANDS.hat.headRound!.source,
    ],
    "hat-brimHat-brim-narrower-than-its-pinch": [
      { width: 0.25 },
      "Leave a pinch on each side of the brim.",
    ],
  }),
  ...faultyCases(childCap, {
    "hat-baseballCap-arched-over-its-side": [
      { arch: 0.8 },
      "The crown rises above the visor.",
    ],
    "hat-baseballCap-without-a-dome": [
      { side: 0.98 },
      "The dome closes over the crown's side.",
    ],
  }),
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
      spanPromise("y", "height", ["side", "crown"]),
      SEWN,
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
      facingPromise("leftBrim", "x", 45),
      facingPromise("hold", "x", 135),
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
      facingPromise("hold", "y", 180),
      facingPromise("leftBrim", "y", 180),
      facingPromise("frontBrim", "y", 180),
    ],
  },
  ...faultyCases(brimHat, {
    "hat-brimHat-crown-all-top": [{ thickness: 0.06 }, "The crown wall lies between brim and top."],
    "hat-brimHat-with-a-cap's-visor": [
      { visorLength: 0.07 } as object,
      OTHER_KIND_REASON,
    ],
  }),
  ...faultyCases(cap, {
    "hat-baseballCap-without-head-room": [{ depth: 0.011 }, "The crown wall leaves room for a head."],
    "hat-baseballCap-lower-than-its-visor": [{ height: 0.015 }, "The crown rises above the visor."],
  }),
  ...faultyCases(beanie, {
    "hat-beanie-without-head-room": [{ depth: 0.02 }, "The cuff leaves room for a head."],
    "hat-beanie-cuff-as-tall-as-the-hat": [{ height: 0.05 }, "The dome stands above the cuff."],
  }),
};
