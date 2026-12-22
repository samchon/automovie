import { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { placedAt } from "./internal/placedAt";
import { spanPromise } from "./internal/spanPromise";

/** What a hanging garment and its storage rack need. */
export const garmentStorageCases: Readonly<Record<string, IArchetypeCase>> = {
  "garment-storage-clothes-hanger-rest": {
    create: () => AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/cases/garmentStorageCases.ts", line: 10, column: 19 }, kind: "clothesHanger", ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger }, 1),
    promises: [
      {
        name: "the hanger weighs its declared mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      ...placedAt("trouserBar", {
        x: 0,
        y: AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger.stock / 2,
        z: 0,
      }),
      ...placedAt("hook", { x: 0, z: 0 }),
      {
        name: "the curl lies over the middle of the hanger",
        read: { type: "distance", from: { site: "hook" }, to: { site: "shoulderLeft" } },
        equals: { read: { type: "distance", from: { site: "hook" }, to: { site: "shoulderRight" } } },
        within: 1e-9,
      },
      {
        name: "the hook sits above the shoulders",
        read: { type: "distance", from: { site: "hook" }, to: { site: "shoulderLeft" }, along: "y" },
        least: 0,
      },
      {
        name: "the trouser bar faces up",
        read: { type: "angle", from: { site: "trouserBar", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the left shoulder site stands above the arm's middle",
        read: {
          type: "distance",
          from: { parts: ["shoulder-left"], align: { y: "center" } },
          to: { site: "shoulderLeft" },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the right shoulder site stands above the arm's middle",
        read: {
          type: "distance",
          from: { parts: ["shoulder-right"], align: { y: "center" } },
          to: { site: "shoulderRight" },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the left shoulder faces upward",
        read: { type: "angle", from: { site: "shoulderLeft", axis: "y" }, to: "y" },
        most: 45,
        within: 1e-6,
      },
      {
        name: "the right shoulder faces upward",
        read: { type: "angle", from: { site: "shoulderRight", axis: "y" }, to: "y" },
        most: 45,
        within: 1e-6,
      },
      {
        name: "the hook's inside top faces down into the curl",
        read: { type: "angle", from: { site: "hook", axis: "y" }, to: "y" },
        equals: 180,
        within: 1e-6,
      },
    ],
  },
  "garment-storage-garment-rack-rest": {
    create: () => AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/cases/garmentStorageCases.ts", line: 82, column: 19 }, kind: "garmentRack", ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack }, 1),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "width"),
      spanPromise("y", "height"),
      spanPromise("z", "depth"),
      {
        name: "the rack weighs its declared mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
        within: 1e-9,
      },
      ...placedAt("rail", {
        x: 0,
        y:
          AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack.height -
          AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack.railDiameter / 2,
        z: 0,
      }),
      {
        name: "the left post stands to the left of the right post",
        read: { type: "distance", from: { site: "rightPost" }, to: { site: "leftPost" }, along: "x" },
        equals: AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack.width - AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack.postDiameter,
        within: 1e-9,
      },
      {
        name: "the rail faces up",
        read: { type: "angle", from: { site: "rail", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the left post faces forward",
        read: { type: "angle", from: { site: "leftPost", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the right post faces forward",
        read: { type: "angle", from: { site: "rightPost", axis: "y" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "garment-storage-clothes-hanger-negative-width": {
    create: () => AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/cases/garmentStorageCases.ts", line: 128, column: 19 }, kind: "clothesHanger", ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger, width: -0.1 }, 1),
    refused: true,
  },
  "garment-storage-clothes-hanger-thick-hook-wire": {
    create: () => AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/cases/garmentStorageCases.ts", line: 132, column: 19 }, kind: "clothesHanger", ...AutoMovieArchetypeGarmentStorage.REFERENCE.clothesHanger, hookWire: 0.03 }, 1),
    refused: true,
  },
  "garment-storage-garment-rack-tall-rail": {
    create: () => AutoMovieArchetypeGarmentStorage.create({ location: { file: "src/executable/cases/garmentStorageCases.ts", line: 136, column: 19 }, kind: "garmentRack", ...AutoMovieArchetypeGarmentStorage.REFERENCE.garmentRack, railDiameter: 2 }, 1),
    refused: true,
  },
};
