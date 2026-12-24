import { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { partReaches } from "./internal/partReaches";
import { spanPromise } from "./internal/spanPromise";

const { handleLength, handleRise } = AutoMovieArchetypeFryingPan.REFERENCE;

/** The angle the long handle climbs above the horizontal, degrees. */
const HANDLE_LEAN: number =
  (Math.atan2(handleRise, handleLength) * 180) / Math.PI;

/** What a cook needs of a sloped skillet. */
export const fryingPanCases: Readonly<Record<string, IArchetypeCase>> = {
  "frying-pan-resting": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 15, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE }, 1),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter", ["floor", "wall"]),
      spanPromise("y", "depth", ["floor", "wall"]),
      spanPromise("z", "diameter", ["floor", "wall"]),
      {
        name: "the pan weighs its mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
      },
      {
        name: "the cooking surface faces up",
        read: { type: "angle", from: { site: "cookingSurface", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the rim faces up",
        read: { type: "angle", from: { site: "rim", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the handle climbs handleRise over its handleLength run",
        read: { type: "angle", from: { site: "handle", axis: "x" }, to: "z" },
        equals: HANDLE_LEAN,
        within: 1e-6,
      },
      {
        name: "the handle grip faces up square to the leaning bar",
        read: { type: "angle", from: { site: "handle", axis: "y" }, to: "y" },
        equals: HANDLE_LEAN,
        within: 1e-6,
      },
      {
        name: "the pan turns in the hand about an axis across the handle",
        read: { type: "angle", from: { site: "handle", axis: "z" }, to: "x" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the cooking surface lies on the floor's top",
        read: {
          type: "distance",
          from: { parts: ["floor"], align: { y: "max" } },
          to: { site: "cookingSurface" },
          along: "y",
        },
        equals: 0,
      },
      {
        name: "the cooking surface spans the flat floor",
        read: { type: "size", site: "cookingSurface", of: "width" },
        equals: { read: { type: "dimension", id: "floorDiameter" } },
      },
      {
        name: "the rim stands at the pan's depth",
        read: { type: "distance", from: { at: {} }, to: { site: "rim" }, along: "y" },
        equals: { read: { type: "dimension", id: "depth" } },
      },
      {
        name: "the rim is as wide as the pan's diameter",
        read: { type: "size", site: "rim", of: "width" },
        equals: { read: { type: "dimension", id: "diameter" } },
      },
      {
        name: "the handle rises above the rim",
        read: {
          type: "distance",
          from: { parts: ["wall"], align: { y: "max" } },
          to: { parts: ["handle"], align: { y: "max" } },
          along: "y",
        },
        least: 0,
      },
      {
        name: "the bracket ends below the rim",
        read: {
          type: "distance",
          from: { parts: ["handleBracket"], align: { y: "max" } },
          to: { site: "rim" },
          along: "y",
        },
        least: 0,
      },
    ],
  },
  "frying-pan-helper-handle": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 114, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: 0.08, width: 0.11, thickness: 0.01 } }, 1),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter", ["floor", "wall"]),
      {
        name: "the helper loop reaches its length from the wall, held inside the wall thickness",
        read: {
          type: "distance",
          from: { site: "helperHandle" },
          to: { parts: ["wall"], align: { z: "min" } },
          along: "z",
        },
        equals: {
          read: { type: "dimension", id: "helperHandleLength" },
          plus: { read: { type: "dimension", id: "wallThickness" }, times: -1 },
        },
      },
      {
        name: "the helper handle site spans the loop's clear width",
        read: { type: "size", site: "helperHandle", of: "length" },
        equals: { read: { type: "dimension", id: "helperHandleWidth" } },
      },
    ],
  },
  "frying-pan-rim-inside-floor": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 139, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, floorDiameter: 0.28 }, 1),
    refused: "The sloped wall widens from the floor's outer edge to the rim.",
  },
  "frying-pan-negative-diameter": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 143, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, diameter: -0.1 }, 1),
    refused: "The round rim is the widest part of the bowl.",
  },
  "frying-pan-helper-length-negative": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 147, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: -0.01, width: 0.11, thickness: 0.01 } }, 1),
    refused: "The helper loop reaches beyond the pan wall.",
  },
  "frying-pan-helper-shorter-than-its-end": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 151, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: 0.04, width: 0.11, thickness: 0.01 } }, 1),
    refused: "The helper loop reaches at least the radius of its rounded end.",
  },
  "frying-pan-bracket-below-floor": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 155, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, wallThickness: 0.05 }, 1),
    refused: true,
  },
  "frying-pan-handle-shorter-than-a-hand": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 159, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, handleLength: 0.09 }, 1),
    refused: "A whole hand fits on the handle beyond its tang.",
  },
  "frying-pan-helper-wider-than-pan": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 163, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: 0.2, width: 0.3, thickness: 0.01 } }, 1),
    refused: true,
  },
  "frying-pan-small-egg-pan": {
    create: () => AutoMovieArchetypeFryingPan.create({
      location: { file: "src/executable/cases/fryingPanCases.ts", line: 166, column: 19 },
      diameter: 0.14, depth: 0.03, floorDiameter: 0.11, wallThickness: 0.002, handleLength: 0.1, handleRise: 0.01,
      handleWidth: 0.022, handleThickness: 0.01, mass: 0.3,
      helperHandle: { length: 0.03, width: 0.04, thickness: 0.006 },
      build: { tang: 0.25, root: 0.5, bracket: { from: 0.3, to: 0.7 }, helper: 0.6, hold: 0.07 },
    }, 1),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "diameter", ["floor", "wall"]),
      spanPromise("y", "depth", ["floor", "wall"]),
      partReaches("helperHandle", "y", "center", 0.018),
      {
        name: "the hold is what the tang leaves of the handle",
        read: { type: "size", site: "handle", of: "length" },
        equals: { read: { type: "dimension", id: "handleLength" }, times: 0.75 },
      },
    ],
  },
};
