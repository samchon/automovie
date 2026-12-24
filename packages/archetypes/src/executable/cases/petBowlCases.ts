import { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { spanPromise } from "./internal/spanPromise";
import { refusalCases } from "./internal/refusalCases";
const BOWL = AutoMovieArchetypePetBowl.REFERENCE.bowl;
const SCOOP = AutoMovieArchetypePetBowl.REFERENCE.foodScoop;
const BAG = AutoMovieArchetypePetBowl.REFERENCE.foodBag;

/** The bag's inner width and depth, and its walls' height over the floor. */
const INNER = {
  width: BAG.bagWidth - 2 * BAG.wallThickness,
  depth: BAG.bagDepth - 2 * BAG.wallThickness,
  height: BAG.bagHeight - BAG.wallThickness,
};
const FOOD_VOLUME: number = INNER.width * INNER.depth * BAG.fill;
const FILM_VOLUME: number =
  BAG.wallThickness *
  (BAG.bagWidth * BAG.bagDepth +
    2 * INNER.height * (BAG.bagDepth + INNER.width));

/** What an animal and its keeper need of the bowl, the scoop and the bag. */
export const petBowlCases: Readonly<Record<string, IArchetypeCase>> = {
  "pet-bowl-bowl-resting": {
    create: () => AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 12, column: 19 }, kind: "bowl", ...BOWL }, 1),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "baseDiameter", ["floor"]),
      spanPromise("y", "height"),
      spanPromise("z", "baseDiameter", ["floor"]),
      {
        name: "the bowl weighs its mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
      },
      {
        name: "the base is as wide as the base diameter",
        read: { type: "size", site: "base", of: "width" },
        equals: { read: { type: "dimension", id: "baseDiameter" } },
      },
      {
        name: "the base is wider than the rim's opening",
        read: { type: "size", site: "base", of: "width" },
        least: { read: { type: "dimension", id: "rimDiameter" } },
      },
      {
        name: "the inside lies on the floor's top",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { site: "inside" },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the inside stands a floor thickness and the foot above the ground",
        read: { type: "distance", from: { at: {} }, to: { site: "inside" }, along: "y" },
        equals: {
          read: { type: "dimension", id: "footHeight" },
          plus: { read: { type: "dimension", id: "floorThickness" } },
        },
      },
      {
        name: "the hollow is as deep as the author's height less the foot and floor",
        read: {
          type: "distance",
          from: { site: "inside" },
          to: { parts: ["rim"], align: { y: "max" } },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "height" },
          plus: {
            read: { type: "dimension", id: "footHeight" },
            times: -1,
            plus: { read: { type: "dimension", id: "floorThickness" }, times: -1 },
          },
        },
      },
      {
        name: "a line down the mouth reaches the inside floor without crossing the bowl",
        read: {
          type: "crossings",
          from: { at: { y: BOWL.height + 0.01 } },
          to: { at: { y: BOWL.footHeight + BOWL.floorThickness + 0.001 } },
        },
        equals: 0,
      },
      {
        name: "the rim grip is taken from above, across the wall",
        read: { type: "angle", from: { site: "rimGrip", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the inside faces up",
        read: { type: "angle", from: { site: "inside", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the base faces down",
        read: { type: "angle", from: { site: "base", axis: "y" }, to: "y" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the rim grip pinches the rim wall",
        read: { type: "size", site: "rimGrip", of: "aperture" },
        equals: { read: { type: "dimension", id: "wallThickness" } },
      },
    ],
  },
  "pet-bowl-scoop-resting": {
    create: () => AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 103, column: 19 }, kind: "foodScoop", ...SCOOP }, 1),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "cupDiameter", ["floor", "wall"]),
      spanPromise("y", "cupDepth", ["floor", "wall"]),
      {
        name: "the scoop weighs its mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
      },
      {
        name: "the cup lies on the floor's top",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { site: "cup" },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the cup is hollow to the author's inner depth",
        read: {
          type: "distance",
          from: { site: "cup" },
          to: { parts: ["wall"], align: { y: "max" } },
          along: "y",
        },
        equals: {
          read: { type: "dimension", id: "cupDepth" },
          plus: { read: { type: "dimension", id: "wallThickness" }, times: -1 },
        },
      },
      {
        name: "a line down the mouth reaches the cup floor without crossing the cup",
        read: {
          type: "crossings",
          from: { at: { y: SCOOP.cupDepth + 0.01 } },
          to: { at: { y: SCOOP.wallThickness + 0.001 } },
        },
        equals: 0,
      },
      {
        name: "the cup faces up",
        read: { type: "angle", from: { site: "cup", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the grip runs the handle's length",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "dimension", id: "handleLength" } },
      },
      {
        name: "the grip points outward along +Z",
        read: { type: "angle", from: { site: "grip", axis: "x" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "pet-bowl-rim-wider-than-base": {
    create: () => AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 165, column: 19 }, kind: "bowl", ...BOWL, baseDiameter: 0.18 }, 1),
    refused: "The base is wider than the outer rim of the bowl.",
  },
  "pet-bowl-food-bag": {
    create: () => AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 169, column: 19 }, kind: "foodBag", ...BAG }, 1),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "bagWidth"),
      spanPromise("y", "bagHeight"),
      spanPromise("z", "bagDepth"),
      {
        name: "the bag weighs its mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
      },
      {
        name: "the hand closes across the bag's depth",
        read: { type: "size", site: "bagGrip", of: "aperture" },
        equals: { read: { type: "dimension", id: "bagDepth" } },
      },
      {
        name: "the bag can be held along the whole side above its floor",
        read: { type: "size", site: "bagGrip", of: "length" },
        equals: {
          read: { type: "dimension", id: "bagHeight" },
          plus: { read: { type: "dimension", id: "wallThickness" }, times: -1 },
        },
      },
      {
        name: "the food lies filled above the bag's floor",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { site: "foodTop" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "fill" } },
      },
      {
        name: "a line down the open top meets nothing above the food",
        read: {
          type: "crossings",
          from: { at: { y: BAG.bagHeight + 0.01 } },
          to: { at: { y: BAG.wallThickness + BAG.fill + 0.001 } },
        },
        equals: 0,
      },
    ],
  },
  "pet-bowl-food-bag-of-dense-food": {
    create: () => AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 215, column: 19 }, kind: "foodBag", ...BAG, foodDensity: 0.9 }, 1),
    promises: [
      {
        name: "the food takes its share of the bag's mass by its stated density",
        read: { type: "mass", parts: ["food"] },
        equals: (BAG.mass * 0.9 * FOOD_VOLUME) / (0.9 * FOOD_VOLUME + FILM_VOLUME),
        within: 1e-6,
      },
    ],
  },
  "pet-bowl-food-bag-overfilled": {
    create: () => AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 208, column: 19 }, kind: "foodBag", ...BAG, fill: 0.3 }, 1),
    refused: "The food lies below the open top.",
  },
  "pet-bowl-scoop-shallower-than-wall": {
    create: () => AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 169, column: 19 }, kind: "foodScoop", ...SCOOP, cupDepth: 0.003 }, 1),
    refused: "The wall rises above the cup's solid floor.",
  },
  "pet-bowl-scoop-narrows-to-its-rim": {
    create: () => AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 173, column: 19 }, kind: "foodScoop", ...SCOOP, cupBaseDiameter: 0.105 }, 1),
    refused: "The cup wall widens from its floor to its open rim.",
  },
  ...refusalCases((change: Partial<typeof BOWL>) =>
    AutoMovieArchetypePetBowl.create({ location: { file: "src/executable/cases/petBowlCases.ts", line: 177, column: 5 }, kind: "bowl", ...BOWL, ...change }, 1), {
    "pet-bowl-foot-ring-without-a-middle": [
      { footHeight: 0.13, height: 0.2 },
      "The rubber foot ring is open in its middle.",
    ],
    "pet-bowl-floor-wider-than-base": [{ floorDiameter: 0.25 }, "The inner floor is narrower than the base."],
    "pet-bowl-floor-wider-than-rim": [{ floorDiameter: 0.2 }, "The inner wall narrows from the rim opening down to the flat floor."],
    "pet-bowl-without-wall": [{ height: 0.02 }, "The wall rises above the floor between the foot ring and the rim."],
    "pet-bowl-foot-ring-thicker-than-base": [{ footHeight: 0.3, height: 0.5 }, "The rubber foot ring is open in its middle."],
  }),
};
