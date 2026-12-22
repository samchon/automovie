import { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { placedAt } from "./internal/placedAt";
import { spanPromise } from "./internal/spanPromise";

type Changes = Partial<
  Record<AutoMovieArchetypeGarmentStorage.Dimension, number>
>;

const FILE = "src/executable/cases/garmentStorageCases.ts";
const HANGER = AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger;
const RACK = AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack;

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
  "garment-storage-clothes-hanger-negative-width": refused(() =>
    hanger({ width: -0.1 }),
  ),
  "garment-storage-clothes-hanger-short-hook": refused(() =>
    hanger({ hookHeight: 0.045 }),
  ),
  "garment-storage-clothes-hanger-thick-wire": refused(() =>
    hanger({ hookWire: 0.03 }),
  ),
  "garment-storage-clothes-hanger-hook-past-height": refused(() =>
    hanger({ height: 0.11 }),
  ),
  "garment-storage-clothes-hanger-stock-past-width": refused(() =>
    hanger({ width: 0.04 }),
  ),
  "garment-storage-clothes-hanger-rack-dimension": refused(() =>
    hanger({ railDiameter: 0.02 }),
  ),
  "garment-storage-garment-rack-narrow": refused(() => rack({ width: 0.1 })),
  "garment-storage-garment-rack-short-feet": refused(() =>
    rack({ depth: 0.05 }),
  ),
  "garment-storage-garment-rack-thick-rail": refused(() =>
    rack({ railDiameter: 0.04 }),
  ),
  "garment-storage-garment-rack-low-lower-rail": refused(() =>
    rack({ lowerRailHeight: 0.04 }),
  ),
  "garment-storage-garment-rack-high-lower-rail": refused(() =>
    rack({ lowerRailHeight: 1.57 }),
  ),
  "garment-storage-garment-rack-hanger-dimension": refused(() =>
    rack({ hookWire: 0.004 }),
  ),
};
