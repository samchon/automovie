import { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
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
        name: "the toss pivot's axis lies across the handle",
        read: { type: "angle", from: { site: "tossPivot", axis: "x" }, to: "x" },
        equals: 0,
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
        name: "the handle site runs the free length from the wall to the tip",
        read: { type: "size", site: "handle", of: "length" },
        equals: {
          read: { type: "dimension", id: "handleLength" },
          plus: { read: { type: "dimension", id: "wallThickness" }, times: -1 },
        },
      },
      {
        name: "the toss pivot lies midway along the handle",
        read: { type: "distance", from: { site: "handle" }, to: { site: "tossPivot" } },
        equals: 0,
      },
      {
        name: "the toss pivot spans the handle's width",
        read: { type: "size", site: "tossPivot", of: "length" },
        equals: { read: { type: "dimension", id: "handleWidth" } },
      },
    ],
  },
  "frying-pan-helper-handle": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 112, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: 0.08, width: 0.11, thickness: 0.01 } }, 1),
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
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 137, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, floorDiameter: 0.28 }, 1),
    refused: true,
  },
  "frying-pan-negative-diameter": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 141, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, diameter: -0.1 }, 1),
    refused: true,
  },
  "frying-pan-helper-length-negative": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 145, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: -0.01, width: 0.11, thickness: 0.01 } }, 1),
    refused: true,
  },
  "frying-pan-helper-shorter-than-its-end": {
    create: () => AutoMovieArchetypeFryingPan.create({ location: { file: "src/executable/cases/fryingPanCases.ts", line: 149, column: 19 }, ...AutoMovieArchetypeFryingPan.REFERENCE, helperHandle: { length: 0.04, width: 0.11, thickness: 0.01 } }, 1),
    refused: true,
  },
};
