import { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { partReaches } from "./internal/partReaches";
import { placedAt } from "./internal/placedAt";
import { refusalCases } from "./internal/refusalCases";
import { spanPromise } from "./internal/spanPromise";

type Changes = Partial<
  Record<AutoMovieArchetypeGarmentStorage.Dimension, number>
>;

const FILE = "src/executable/cases/garmentStorageCases.ts";
const HANGER = AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger;
const RACK = AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack;

/** A small slim hanger and a low narrow rack of an author's own sizes. */
const OWN = {
  hanger: {
    width: 0.38,
    height: 0.2,
    thickness: 0.01,
    stock: 0.01,
    shoulderStock: 0.02,
    hookHeight: 0.085,
    hookWire: 0.0035,
    hookRadius: 0.02,
    mass: 0.09,
  },
  rack: {
    width: 0.9,
    height: 1.4,
    depth: 0.42,
    postDiameter: 0.03,
    railDiameter: 0.022,
    lowerRailHeight: 0.2,
    mass: 4,
  },
} as const;
const hanger = (changes: Changes = {}) =>
  AutoMovieArchetypeGarmentStorage.create({
    location: { file: FILE, line: 18, column: 3 },
    kind: "clothesHanger",
    ...HANGER,
    ...changes,
  });

const rack = (changes: Changes = {}) =>
  AutoMovieArchetypeGarmentStorage.create({
    location: { file: FILE, line: 26, column: 3 },
    kind: "garmentRack",
    ...RACK,
    ...changes,
  });

const refused = (create: IArchetypeCase["create"]): IArchetypeCase => ({
  create,
  refused: true,
});

/** What a hanging garment and its storage rack need. */
export const garmentStorageCases: Readonly<Record<string, IArchetypeCase>> = {
  "garment-storage-clothes-hanger-rest": {
    create: () => hanger(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      ...placedAt("trouserBar", { x: 0, y: HANGER.stock / 2, z: 0 }),
      ...placedAt("hook", { x: 0, z: 0 }),
      {
        name: "the hook's inside lies a wire below its top",
        read: {
          type: "distance",
          from: { site: "hook" },
          to: { parts: ["hook"], align: { y: "max" } },
          along: "y",
        },
        equals: HANGER.hookWire,
        within: 1e-9,
      },
      {
        name: "a rail fits between the inside of the hook and its neck",
        read: {
          type: "crossings",
          from: { site: "hook", offset: { y: 0.001 } },
          to: { site: "hook", offset: { y: 0.044 } },
        },
        equals: 0,
      },
      {
        name: "the hook hangs over the middle of the hanger",
        read: {
          type: "distance",
          from: { site: "hook" },
          to: { site: "shoulderLeft" },
        },
        equals: {
          read: {
            type: "distance",
            from: { site: "hook" },
            to: { site: "shoulderRight" },
          },
        },
        within: 1e-9,
      },
      {
        name: "the hook hangs above the shoulders",
        read: {
          type: "distance",
          from: { site: "shoulderLeft" },
          to: { site: "hook" },
          along: "y",
        },
        least: 0.1,
      },
      ...(["Left", "Right"] as const).flatMap((side) => [
        {
          name: `the ${side} shoulder lies above the trouser bar`,
          read: {
            type: "distance",
            from: { site: "trouserBar" },
            to: { site: `shoulder${side}` },
            along: "y",
          },
          least: 0.03,
        } as const,
        {
          name: `the ${side} shoulder faces up and outward`,
          read: {
            type: "angle",
            from: { site: `shoulder${side}`, axis: "y" },
            to: "y",
          },
          least: 5,
          most: 45,
        } as const,
      ]),
      facingPromise("trouserBar", "y", 0),
      facingPromise("hook", "y", 180),
    ],
  },
  "garment-storage-garment-rack-rest": {
    create: () => rack(),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      spanPromise("z", "depth"),
      {
        name: "the rail hangs over the middle of the feet",
        read: {
          type: "distance",
          from: { parts: ["foot-left", "foot-right"] },
          to: { site: "rail" },
          along: "z",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "a hanger's hook passes over the rail below the post heads",
        read: {
          type: "distance",
          from: { parts: ["rail"], align: { y: "max" } },
          to: { parts: ["post-left"], align: { y: "max" } },
          along: "y",
        },
        least: 0,
        most: 0.01,
      },
      {
        name: "a coat hangs clear of the lower rail",
        read: {
          type: "distance",
          from: { parts: ["lower-rail"], align: { y: "max" } },
          to: { site: "rail" },
          along: "y",
        },
        least: 1.2,
      },
      {
        name: "the left post stands toward +X of the right post",
        read: {
          type: "distance",
          from: { site: "rightPost" },
          to: { site: "leftPost" },
          along: "x",
        },
        equals: RACK.width - RACK.postDiameter,
        within: 1e-9,
      },
      {
        name: "the rail's free run ends at the posts",
        read: { type: "gap", from: ["post-left"], to: ["post-right"] },
        equals: { read: { type: "size", site: "rail", of: "length" } },
        within: 1e-6,
      },
      facingPromise("rail", "y", 0),
      facingPromise("leftPost", "z", 0),
      facingPromise("rightPost", "z", 0),
    ],
  },
  "garment-storage-clothes-hanger-own-sizes": {
    create: () => hanger(OWN.hanger),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      partReaches(
        "shoulder-left",
        "y",
        "max",
        OWN.hanger.height - OWN.hanger.hookHeight + OWN.hanger.shoulderStock / 2,
      ),
    ],
  },
  "garment-storage-garment-rack-own-sizes": {
    create: () => rack(OWN.rack),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      spanPromise("z", "depth"),
      ...placedAt("rail", {
        x: 0,
        y: OWN.rack.height - OWN.rack.postDiameter / 2,
        z: 0,
      }),
    ],
  },
  ...refusalCases(hanger, {
    "garment-storage-clothes-hanger-negative-width": [{ width: -0.1 }, "The span of the hanger's arms from tip to tip."],
    "garment-storage-clothes-hanger-short-hook": [{ hookHeight: 0.045 }, "The hook's neck and bend fit below its curl."],
    "garment-storage-clothes-hanger-thick-wire": [{ hookWire: 0.03 }, "The curl leaves room for a rail inside it."],
    "garment-storage-clothes-hanger-hook-past-height": [{ height: 0.11 }, "The arms fall from their joint to the trouser bar."],
    "garment-storage-clothes-hanger-stock-past-width": [{ width: 0.04 }, "The trouser bar has a free run between the arm tips."],
  }),
  ...refusalCases(rack, {
    "garment-storage-garment-rack-narrow": [{ width: 0.1 }, "The rail has a free run between both posts."],
    "garment-storage-garment-rack-short-feet": [{ depth: 0.05 }, "The feet reach in front of and behind the posts."],
    "garment-storage-garment-rack-thick-rail": [{ railDiameter: 0.04 }, "The rail ends inside the heads of the posts."],
    "garment-storage-garment-rack-low-lower-rail": [{ lowerRailHeight: 0.04 }, "lower-rail enters"],
    "garment-storage-garment-rack-high-lower-rail": [{ lowerRailHeight: 1.57 }, "lower-rail enters"],
  }),
  "garment-storage-clothes-hanger-rack-dimension": refused(() =>
    hanger({ railDiameter: 0.02 }),
  ),

  "garment-storage-garment-rack-hanger-dimension": refused(() =>
    rack({ hookWire: 0.004 }),
  ),
};
