import type { IAutoMoviePart } from "@automovie/interface";

import { AutoMovieArchetypeClayWorkpiece } from "../../templates/props/AutoMovieArchetypeClayWorkpiece";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { MASS_PROMISE } from "./internal/MASS_PROMISE";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { facingPromise } from "./internal/facingPromise";
import { liesOn } from "./internal/liesOn";
import { spanPromise } from "./internal/spanPromise";

const clay = (
  kind: AutoMovieArchetypeClayWorkpiece.Kind,
  changes: Partial<
    Record<AutoMovieArchetypeClayWorkpiece.Dimension, number>
  > = {},
): IAutoMoviePart =>
  AutoMovieArchetypeClayWorkpiece.part({
    kind,
    ...AutoMovieArchetypeClayWorkpiece.REFERENCE[kind],
    ...changes,
    kg: changes.mass ?? AutoMovieArchetypeClayWorkpiece.REFERENCE[kind].mass,
  });

/** What the hands find at every stage. */
const WORKED: readonly IArchetypePromise[] = [
  RESTING_PROMISE,
  MASS_PROMISE,
  spanPromise("x", "bellyDiameter", ["wall"]),
  liesOn("wall", "floor"),
  facingPromise("leftOuterWall", "x", 0),
  facingPromise("rightOuterWall", "x", 180),
  facingPromise("mount", "y", 180),
  facingPromise("inside", "y", 0),
  facingPromise("innerEdge", "x", 180),
  facingPromise("rimTop", "y", 0),
  {
    name: "the hands meet the clay across its widest place",
    read: {
      type: "distance",
      from: { site: "rightOuterWall" },
      to: { site: "leftOuterWall" },
      along: "x",
    },
    equals: { read: { type: "extent", along: "x", parts: ["wall"] } },
  },
  {
    name: "the top stands its height above the wheel",
    read: {
      type: "distance",
      from: { site: "mount" },
      to: { site: "rimTop" },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "height" } },
  },
  {
    name: "the inner fingers press the wall of the mouth",
    read: {
      type: "distance",
      from: { at: {} },
      to: { site: "innerEdge" },
      along: "x",
    },
    equals: { read: { type: "dimension", id: "mouthDiameter" }, times: 0.5 },
  },
  {
    name: "the hollow stands its floor's thickness above the wheel",
    read: {
      type: "distance",
      from: { site: "mount" },
      to: { site: "inside" },
      along: "y",
    },
    equals: { read: { type: "dimension", id: "floorThickness" } },
  },
];

/** What a potter's hands need of the clay. */
export const clayWorkpieceCases: Readonly<Record<string, IArchetypeCase>> = {
  "clay-workpiece-mound": { create: () => clay("mound"), promises: WORKED },
  "clay-workpiece-opened": { create: () => clay("opened"), promises: WORKED },
  "clay-workpiece-cylinder": {
    create: () => clay("cylinder"),
    promises: WORKED,
  },
  "clay-workpiece-vessel": { create: () => clay("vessel"), promises: WORKED },
  // One lump goes through all its stages, and the hands go along with its wall.
  "clay-workpiece-mound-worked-to-a-vessel": {
    create: () =>
      AutoMovieArchetypeClayWorkpiece.part({
        kind: "mound",
        ...AutoMovieArchetypeClayWorkpiece.REFERENCE.mound,
        kg: AutoMovieArchetypeClayWorkpiece.REFERENCE.mound.mass,
        later: (["opened", "cylinder", "vessel"] as const).map((kind) => ({
          ...AutoMovieArchetypeClayWorkpiece.REFERENCE[kind],
          kind,
        })),
      }),
    state: { worked: 3 },
    promises: [
      RESTING_PROMISE,
      {
        name: "the hands meet the vessel across its belly",
        read: {
          type: "distance",
          from: { site: "rightOuterWall" },
          to: { site: "leftOuterWall" },
          along: "x",
        },
        equals: 0.15,
      },
      {
        name: "the top stands the vessel's height above the wheel",
        read: {
          type: "distance",
          from: { site: "mount" },
          to: { site: "rimTop" },
          along: "y",
        },
        equals: 0.13,
      },
      {
        name: "the inner fingers press the wall of the vessel's mouth",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "innerEdge" },
          along: "x",
        },
        equals: 0.047,
      },
    ],
  },
  "clay-workpiece-own-bowl": {
    create: () =>
      AutoMovieArchetypeClayWorkpiece.part({
        kind: "vessel",
        baseDiameter: 0.12,
        bellyDiameter: 0.26,
        rimDiameter: 0.24,
        floorDiameter: 0.1,
        hollowDiameter: 0.24,
        mouthDiameter: 0.225,
        height: 0.1,
        floorThickness: 0.01,
        kg: 1.4,
        // The pot's own shoulder begins at this belly, so the bowl states its own.
        profile: {
          belly: 0.6,
          shoulder: [
            { up: 0.7, into: 0.18 },
            { up: 0.8, into: 0.58 },
            { up: 0.9, into: 0.92 },
            { up: 0.96, into: 1 },
          ],
        },
      }),
    promises: [
      ...WORKED,
      {
        name: "the bowl is widest where its author drew it",
        read: {
          type: "distance",
          from: { site: "inside" },
          to: { site: "leftOuterWall" },
          along: "y",
        },
        equals: 0.054,
      },
    ],
  },
  "clay-workpiece-floor-beyond-base": {
    create: () => clay("vessel", { floorDiameter: 0.1 }),
    faults: "The clay stands round the floor of its hollow.",
  },
  "clay-workpiece-hollow-beyond-belly": {
    create: () => clay("vessel", { hollowDiameter: 0.16 }),
    faults: "The clay stands round its hollow.",
  },
  "clay-workpiece-mouth-beyond-rim": {
    create: () => clay("vessel", { mouthDiameter: 0.12 }),
    faults: "The rim runs round the mouth.",
  },
  "clay-workpiece-wide-base": {
    create: () => clay("vessel", { baseDiameter: 0.16 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "clay-workpiece-wide-rim": {
    create: () => clay("vessel", { rimDiameter: 0.16 }),
    promises: [RESTING_PROMISE, MASS_PROMISE],
  },
  "clay-workpiece-thick-floor": {
    create: () => clay("vessel", { floorThickness: 0.14 }),
    faults: "The wall rises from the floor to the rim.",
  },
};
