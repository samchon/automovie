import { AutoMovieGeometryMath } from "@automovie/geometry";
import { AutoMovieArchetypeFryingPan } from "../../templates/props/AutoMovieArchetypeFryingPan";
import type { IArchetypeCase } from "./IArchetypeCase";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { asPartCase } from "./internal/asPartCase";
import { partReaches } from "./internal/partReaches";
import { spanPromise } from "./internal/spanPromise";

const { handleLength, handleRise, diameter, floorDiameter, wallThickness } = AutoMovieArchetypeFryingPan.REFERENCE;
const { root } = AutoMovieArchetypeFryingPan.BUILD;

/** The angle the long handle climbs above the horizontal, degrees. */
const HANDLE_LEAN: number =
  (AutoMovieGeometryMath.atan2(
    handleRise,
    0.5 * diameter - wallThickness + handleLength - (0.5 * floorDiameter + wallThickness + root * (0.5 * diameter - 0.5 * floorDiameter - wallThickness) - 0.5 * wallThickness),
  ) * 180) / Math.PI;

/** What a cook needs of a sloped skillet. */
export const fryingPanCases: Readonly<Record<string, IArchetypeCase>> = {
  "frying-pan-resting": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter", ["pan"]),
      spanPromise("y", "depth", ["pan"]),
      spanPromise("z", "diameter", ["pan"]),
      {
        name: "the pan weighs its mass",
        read: { type: "mass" },
        equals: { read: { type: "dimension", id: "mass" } },
      },
      {
        name: "the cooking surface faces up",
        read: { type: "angle", from: { site: "inside", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the rim faces up",
        read: { type: "angle", from: { site: "edge", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the handle climbs handleRise over its run from the wall",
        read: { type: "angle", from: { site: "grip", axis: "x" }, to: "z" },
        equals: HANDLE_LEAN,
        within: 1e-6,
      },
      {
        name: "the handle grip faces up square to the leaning bar",
        read: { type: "angle", from: { site: "grip", axis: "y" }, to: "y" },
        equals: HANDLE_LEAN,
        within: 1e-6,
      },
      {
        name: "the pan turns in the hand about an axis across the handle",
        read: { type: "angle", from: { site: "grip", axis: "z" }, to: "x" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: "the cooking surface lies on the floor's top",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "inside" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "wallThickness" } },
      },
      {
        name: "the cooking surface spans the flat floor",
        read: { type: "size", site: "inside", of: "width" },
        equals: { read: { type: "dimension", id: "floorDiameter" } },
      },
      {
        name: "the rim stands at the pan's depth",
        read: { type: "distance", from: { at: {} }, to: { site: "edge" }, along: "y" },
        equals: { read: { type: "dimension", id: "depth" } },
      },
      {
        name: "the rim is as wide as the pan's diameter",
        read: { type: "size", site: "edge", of: "width" },
        equals: { read: { type: "dimension", id: "diameter" } },
      },
      {
        name: "the handle rises above the rim",
        read: {
          type: "distance",
          from: { parts: ["pan"], align: { y: "max" } },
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
          to: { site: "edge" },
          along: "y",
        },
        least: 0,
      },
    ],
  },
  "frying-pan-helper-handle": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass, helperHandle: { length: 0.08, width: 0.11, thickness: 0.01 } }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      spanPromise("x", "diameter", ["pan"]),
      {
        name: "the helper loop reaches its outer length beyond the sloped wall",
        read: {
          type: "distance",
          from: { parts: ["helperBar"], align: { z: "min" } },
          to: { at: { z: -(0.5 * floorDiameter + wallThickness + AutoMovieArchetypeFryingPan.BUILD.helper * (0.5 * diameter - 0.5 * floorDiameter - wallThickness)) } },
          along: "z",
        },
        equals: { read: { type: "dimension", id: "helperHandleLength" } },
      },
      {
        name: "the helper handle site spans the loop's clear width",
        read: { type: "size", site: "helperGrip", of: "length" },
        equals: { read: { type: "dimension", id: "helperHandleWidth" } },
      },
    ],
  },
  "frying-pan-rim-inside-floor": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass, floorDiameter: 0.28 }), { seed: 1 }),
    faults: "The sloped wall widens from the floor's outer edge to the rim.",
  },
  "frying-pan-negative-diameter": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass, diameter: -0.1 }), { seed: 1 }),
    faults: "The round rim is the widest part of the bowl.",
  },
  "frying-pan-helper-length-negative": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass, helperHandle: { length: -0.01, width: 0.11, thickness: 0.01 } }), { seed: 1 }),
    faults: "The helper loop reaches beyond the pan wall.",
  },
  "frying-pan-helper-shorter-than-its-end": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass, helperHandle: { length: 0.04, width: 0.11, thickness: 0.01 } }), { seed: 1 }),
    faults: "The helper loop reaches at least the radius of its rounded end.",
  },
  "frying-pan-bracket-below-floor": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass, wallThickness: 0.05 }), { seed: 1 }),
    faults: true,
  },
  "frying-pan-handle-shorter-than-a-hand": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass, handleLength: 0.09, build: { hold: 0.1 } }), { seed: 1 }),
    faults: "A whole hand fits on the handle beyond its tang.",
  },
  "frying-pan-helper-wider-than-pan": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({ ...AutoMovieArchetypeFryingPan.REFERENCE, kg: AutoMovieArchetypeFryingPan.REFERENCE.mass, helperHandle: { length: 0.2, width: 0.3, thickness: 0.01 } }), { seed: 1 }),
    faults: true,
  },
  "frying-pan-small-egg-pan": {
    create: () => asPartCase("case", AutoMovieArchetypeFryingPan.part({
      diameter: 0.14, depth: 0.03, floorDiameter: 0.11, wallThickness: 0.002, handleLength: 0.1, handleRise: 0.01,
      handleWidth: 0.022, handleThickness: 0.01, kg: 0.3,
      helperHandle: { length: 0.03, width: 0.04, thickness: 0.006 },
      build: { tang: 0.25, root: 0.5, bracket: { from: 0.3, to: 0.7 }, helper: 0.6, hold: 0.07 },
    }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      spanPromise("x", "diameter", ["pan"]),
      spanPromise("y", "depth", ["pan"]),
      partReaches("helperGrip", "y", "center", 0.018),
      {
        name: "the hold is what the tang leaves of the handle",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "dimension", id: "handleLength" }, times: 0.75 },
      },
    ],
  },
};
