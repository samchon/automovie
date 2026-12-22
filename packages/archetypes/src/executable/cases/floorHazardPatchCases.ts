import { AutoMovieArchetypeFloorHazardPatch } from "../../models/architecture/structure/AutoMovieArchetypeFloorHazardPatch";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";

const FILE = "src/executable/cases/floorHazardPatchCases.ts";
const REFERENCE = AutoMovieArchetypeFloorHazardPatch.REFERENCE;

const water = (
  kind: AutoMovieArchetypeFloorHazardPatch.Water,
  change: Partial<AutoMovieArchetypeFloorHazardPatch.IWater> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeFloorHazardPatch.create({
    location: { file: FILE, line: 13, column: 3 },
    kind,
    ...REFERENCE[kind],
    ...change,
  });

const sign = (
  change: Partial<AutoMovieArchetypeFloorHazardPatch.ISign> = {},
): ReturnType<IArchetypeCase["create"]> =>
  AutoMovieArchetypeFloorHazardPatch.create({
    location: { file: FILE, line: 23, column: 3 },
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
  "floorHazardPatch-no-thickness": {
    create: () => water("puddle", { thickness: 0 }),
    refused: true,
  },
  "floorHazardPatch-sign-too-narrow-for-its-bar": {
    create: () => sign({ width: 0.1 }),
    refused: true,
  },
  "floorHazardPatch-sign-spread-flat": {
    create: () => sign({ spread: 0.65 }),
    refused: true,
  },
};
