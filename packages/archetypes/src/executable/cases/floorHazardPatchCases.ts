import { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { pairedPartCases } from "./internal/pairedPartCases";
import { partReaches } from "./internal/partReaches";
import { travelEndState } from "./internal/travelEndState";

const REFERENCE = AutoMovieArchetypeFloorHazardPatch.REFERENCE;

const water = (
  kind: AutoMovieArchetypeFloorHazardPatch.Water,
  change: Partial<AutoMovieArchetypeFloorHazardPatch.IWater> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeFloorHazardPatch.create({
    kind,
    ...REFERENCE[kind],
    ...change,
  });

const sign = (
  change: Partial<AutoMovieArchetypeFloorHazardPatch.ISign & Pick<AutoMovieArchetypeFloorHazardPatch.ISignParams, "build">> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeFloorHazardPatch.create({
    kind: "wetFloorSign",
    ...REFERENCE.wetFloorSign,
    ...change,
  });

const WATER: readonly IArchetypePromise[] = [
  RESTING_PROMISE,
  {
    name: "the water is as deep as stated",
    read: { type: "extent", parts: ["water"], along: "y" },
    equals: { read: { type: "dimension", id: "thickness" } },
    within: 1e-9,
  },
  ...(["perimeter", "center"] as const).flatMap(
    (site): readonly IArchetypePromise[] => [
      {
        name: `${site} lies on top of the water`,
        read: { type: "distance", from: { at: {} }, to: { site }, along: "y" },
        equals: { read: { type: "dimension", id: "thickness" } },
        within: 1e-9,
      },
      {
        name: `${site} faces up`,
        read: { type: "angle", from: { site, axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
    ],
  ),
  {
    name: "the outline's front lies at the water's front",
    read: { type: "siteExtent", site: "perimeter", along: "z", end: "max" },
    equals: {
      read: { type: "extent", parts: ["water"], along: "z", end: "max" },
    },
    within: 1e-9,
  },
];

/** A puddle, a wet patch and the sign set up beside it. */
export const floorHazardPatchCases: Readonly<Record<string, IArchetypeCase>> = {
  ...pairedPartCases("floor-hazard-part-warning", () =>
    AutoMovieArchetypeFloorHazardPatch.part({ kind: "wetFloorSign" }), {
    promises: [
      RESTING_PROMISE,
      { name: "the sign weighs 1.2 kg", read: { type: "mass" }, equals: 1.2 },
      {
        name: "the carrying bar stands a radius below the top",
        read: { type: "distance", from: { at: {} }, to: { site: "signGrip" }, along: "y" },
        equals: 0.641,
      },
    ],
  }),
  "floorHazardPatch-puddle": { create: () => water("puddle"), promises: WATER },
  "floorHazardPatch-wet-patch": {
    create: () => water("wetFloorPatch"),
    promises: WATER,
  },
  "floorHazardPatch-sign": {
    create: () => sign(),
    promises: [
      RESTING_PROMISE,
      {
        name: "both panels stand on the floor",
        each: "panel-",
        read: {
          type: "distance",
          from: { at: {} },
          to: { parts: ["$"], align: { y: "min" } },
          along: "y",
        },
        equals: 0,
        within: 1e-9,
      },
      {
        name: "fingers fit between the carrying bar and the cap",
        read: { type: "gap", from: ["handle"], to: ["cap"] },
        least: 0.035,
      },
      {
        name: "the hand comes down on the carrying bar",
        read: { type: "angle", from: { site: "signGrip", axis: "y" }, to: "y" },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the carrying bar runs across the panels",
        read: { type: "angle", from: { site: "signGrip", axis: "x" }, to: "x" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "floorHazardPatch-sign-folded": {
    create: () => sign(),
    state: travelEndState("frontFold"),
    promises: [
      { name: "the folded panels lie on each other", read: { type: "extent", parts: ["panel-front", "panel-back"], along: "z" }, equals: 0.024, within: 2e-3 },
    ],
  },
  "floorHazardPatch-no-thickness": {
    create: () => water("puddle", { thickness: 0 }),
    faults: true,
  },
  "floorHazardPatch-sign-too-narrow-for-its-bar": {
    create: () => sign({ width: 0.1 }),
    faults: true,
  },
  "floorHazardPatch-sign-lower-than-its-bar": {
    create: () => sign({ height: 0.08 }),
    faults: true,
  },
  "floorHazardPatch-sign-with-its-feet-together": {
    create: () => sign({ spread: 0.005 }),
    faults: true,
  },
  "floorHazardPatch-tall-sign-with-a-long-bar": {
    create: () => sign({ width: 0.4, height: 0.95, spread: 0.5, panel: 0.008, mass: 2.1, build: { bar: 0.2, rod: 0.012, rise: 0.06, cap: 0.04 } }),
    promises: [
      RESTING_PROMISE,
      MASS_PROMISE,
      partReaches("handle", "y", "center", 0.938),
      partReaches("cap", "y", "max", 0.878),
      partReaches("cap", "x", "max", 0.2),
      partReaches("handle-post-left", "x", "center", 0.1),
      partReaches("panel-front", "y", "max", 0.838, 0.01),
    ],
  },
  "floorHazardPatch-deep-triangular-puddle": {
    create: () => water("puddle", { thickness: 0.02, footprint: [{ x: 0, z: 0.6 }, { x: 0.3, z: 0 }, { x: -0.3, z: 0 }] }),
    promises: [
      ...WATER,
      // Half of 0.6 m by 0.6 m, 20 mm deep.
      { name: "the water weighs what the outline holds", read: { type: "mass" }, equals: 3.6, within: 1e-6 },
      { name: "the middle lies over the triangle's", read: { type: "distance", from: { at: {} }, to: { site: "center" }, along: "z" }, equals: 0.2, within: 1e-6 },
    ],
  },
};
