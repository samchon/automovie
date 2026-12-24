import { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";
import type { ArchetypePoint } from "./ArchetypePoint";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { WALL_INPUTS } from "./internal/WALL_INPUTS";
import { standsOnFloor } from "./internal/standsOnFloor";

/** Thickness of a hand between the edge and what lies under it, metres. */
const HAND: number = 0.03;

/**
 * Each corner grip wraps the lower edge of its part from below, and nothing
 * stands where the hand goes.
 *
 * @param held The part of the front left, front right, rear left and rear right
 *   grip.
 * @param along The model axis the hand closes along.
 */
function corners(
  held: readonly [string, string, string, string],
  along: "x" | "z",
): IArchetypePromise[] {
  return (
    [
      ["frontLeftLift", held[0], 1, 1],
      ["frontRightLift", held[1], -1, 1],
      ["rearLeftLift", held[2], 1, -1],
      ["rearRightLift", held[3], -1, -1],
    ] as const
  ).flatMap(([site, part, x, z]): IArchetypePromise[] => {
    const under = (share: number): ArchetypePoint => ({
      site,
      offset: { x: share, y: HAND },
    });
    return [
      {
        name: `the ${site} grip wraps the lower edge of the ${part}`,
        read: {
          type: "distance",
          from: { parts: [part], align: { y: "min" } },
          to: { site },
          along: "y",
        },
        equals: { read: { type: "size", site, of: "aperture" }, times: 0.5 },
      },
      {
        name: `the ${site} grip faces down`,
        read: { type: "angle", from: { site, axis: "y" }, to: "y" },
        equals: 180,
        within: 1e-6,
      },
      {
        name: `the hand on the ${site} grip closes along ${along}`,
        read: { type: "angle", from: { site, axis: "x" }, to: along },
        equals: 0,
        within: 1e-6,
      },
      ...([
        ["x", x],
        ["z", z],
      ] as const).map(
        ([axis, sign]): IArchetypePromise => ({
          name: `the ${site} grip lies toward its corner along ${axis}`,
          read: { type: "distance", from: { at: {} }, to: { site }, along: axis },
          ...(sign === 1 ? { least: 0.05 } : { most: -0.05 }),
        }),
      ),
      {
        name: `no part crosses the hand under the ${site} grip`,
        read: { type: "crossings", from: under(-0.05), to: under(0.05) },
        equals: 0,
      },
    ];
  });
}

/**
 * The corner lift grips of heavy furniture, the perch edges of tables and low
 * walls and the hand lines of stair rails.
 */
export const furnitureLiftCases: Readonly<Record<string, IArchetypeCase>> = {
  "table-lift-perch": {
    create: () =>
      AutoMovieArchetypeTable.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 94, column: 7 },
          kind: "dining",
          mass: 34,
        },
        42,
      ),
    promises: [
      ...corners(["top", "top", "top", "top"], "z"),
      {
        name: "the perch edge is the middle of the front edge of the top",
        read: {
          type: "distance",
          from: { site: "perchEdge" },
          to: { parts: ["top"], align: { x: "center", y: "max", z: "max" } },
        },
        equals: 0,
      },
    ],
  },
  "seat-sofa-on-feet": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 117, column: 7 },
          kind: "sofa",
          ...FURNITURE_INPUTS.seat.sofa,
          footHeight: 0.1,
        },
        31,
      ),
    promises: [
      RESTING_PROMISE,
      standsOnFloor("foot-"),
      ...corners(["board-front", "board-front", "board-rear", "board-rear"], "x"),
      ...["arm-left", "arm-right", "board-front", "board-rear"].map(
        (part): IArchetypePromise => ({
          name: `the ${part} hangs at the stated foot height`,
          read: {
            type: "distance",
            from: { at: {} },
            to: { parts: [part], align: { y: "min" } },
            along: "y",
          },
          equals: { read: { type: "dimension", id: "footHeight" } },
        }),
      ),
      {
        name: "the plinth clears the boards' lower edges by a finger's depth",
        read: {
          type: "distance",
          from: { parts: ["board-front"], align: { y: "min" } },
          to: { parts: ["plinth"], align: { y: "min" } },
          along: "y",
        },
        least: 0.03,
      },
    ],
  },
  "seat-sofa-feet-too-low-for-a-hand": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 156, column: 7 },
          kind: "sofa",
          ...FURNITURE_INPUTS.seat.sofa,
          footHeight: 0.02,
        },
        31,
      ),
    refused: true,
  },
  "seat-sofa-feet-as-tall-as-the-seat": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 169, column: 7 },
          kind: "sofa",
          ...FURNITURE_INPUTS.seat.sofa,
          footHeight: 0.4,
        },
        31,
      ),
    refused: true,
  },
  "seat-bench-without-sofa-feet": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 182, column: 7 },
          kind: "bench",
          ...FURNITURE_INPUTS.seat.bench,
          footHeight: 0.1,
        },
        31,
      ),
    refused: true,
  },
  "seat-armchair-lifts": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 195, column: 7 },
          kind: "armchair",
          ...FURNITURE_INPUTS.seat.armchair,
        },
        31,
      ),
    promises: [
      RESTING_PROMISE,
      ...corners(["seat", "seat", "seat", "seat"], "x"),
    ],
  },
  "seat-bench-lifts": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 210, column: 7 },
          kind: "bench",
          ...FURNITURE_INPUTS.seat.bench,
        },
        31,
      ),
    promises: [
      RESTING_PROMISE,
      ...corners(["seat", "seat", "seat", "seat"], "z"),
    ],
  },
  "bed-platform-on-feet": {
    create: () =>
      AutoMovieArchetypeBed.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 225, column: 7 },
          kind: "single",
          ...FURNITURE_INPUTS.bed.single,
          footHeight: 0.1,
        },
        1,
      ),
    promises: [
      RESTING_PROMISE,
      standsOnFloor("foot-"),
      standsOnFloor("headboard"),
      ...corners(
        [
          "side-board-left",
          "side-board-right",
          "side-board-left",
          "side-board-right",
        ],
        "z",
      ),
      {
        name: "a grip has the side board as far as the corner",
        read: { type: "size", site: "frontLeftLift", of: "length" },
        // Twice the 0.17 m from the foot end to the grip's middle.
        equals: 0.34,
        within: 1e-9,
      },
      {
        name: "the raised bed keeps its mattress top at the stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "surface" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "bed-platform-nearer-the-floor-than-a-hand": {
    create: () =>
      AutoMovieArchetypeBed.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 266, column: 7 },
          kind: "single",
          ...FURNITURE_INPUTS.bed.single,
          footHeight: 0.04,
        },
        1,
      ),
    refused: "The back of a hand goes under the lifted edge.",
  },
  "bed-platform-that-nobody-lifts": {
    create: () =>
      AutoMovieArchetypeBed.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 279, column: 7 },
          kind: "single",
          ...FURNITURE_INPUTS.bed.single,
          footHeight: 0.04,
          build: { handRoom: 0.02 },
        },
        1,
      ),
    promises: [RESTING_PROMISE, standsOnFloor("foot-")],
  },
  "bed-bunk-lifts": {
    create: () =>
      AutoMovieArchetypeBed.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 261, column: 7 },
          kind: "bunk",
          ...FURNITURE_INPUTS.bed.bunk,
        },
        1,
      ),
    promises: [
      RESTING_PROMISE,
      ...corners(["base-lower", "base-lower", "base-lower", "base-lower"], "z"),
    ],
  },
  "table-altar-lifts": {
    create: () =>
      AutoMovieArchetypeTable.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 276, column: 7 },
          kind: "altar",
          mass: 145,
        },
        42,
      ),
    promises: [RESTING_PROMISE, ...corners(["top", "top", "top", "top"], "x")],
  },
  "bed-crib-lifts": {
    create: () =>
      AutoMovieArchetypeBed.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 288, column: 7 },
          kind: "crib",
          ...FURNITURE_INPUTS.bed.crib,
        },
        1,
      ),
    promises: [
      RESTING_PROMISE,
      ...corners(
        ["base-side-a", "base-side-b", "base-side-a", "base-side-b"],
        "z",
      ),
    ],
  },
  "bed-crib-without-platform-feet": {
    create: () =>
      AutoMovieArchetypeBed.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 306, column: 7 },
          kind: "crib",
          ...FURNITURE_INPUTS.bed.crib,
          footHeight: 0.1,
        },
        1,
      ),
    refused: true,
  },
  "scenicContainer-moldedCrate-hand-holds": {
    create: () =>
      AutoMovieArchetypeMoldedCrate.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 319, column: 7 },
          handHolds: true,
        },
        1,
      ),
    promises: [
      RESTING_PROMISE,
      ...corners(["rim-z-1", "rim-z--1", "rim-z-1", "rim-z--1"], "z"),
    ],
  },
  "wall-low-perch": {
    create: () => AutoMovieArchetypeWall.create(WALL_INPUTS.low),
    promises: [
      {
        name: "the perch edge is the front edge of the low wall's top",
        read: {
          type: "distance",
          from: { parts: ["wall"], align: { y: "max", z: "max" } },
          to: { site: "seat" },
        },
        equals: 0,
      },
      {
        name: "a sitter on the low wall faces ahead",
        read: { type: "angle", from: { site: "seat", axis: "z" }, to: "z" },
        equals: 0,
        within: 1e-6,
      },
    ],
  },
  "wall-full-no-perch": {
    create: () => AutoMovieArchetypeWall.create(WALL_INPUTS.full),
    promises: [
      {
        name: "a full wall keeps its top ledge",
        read: { type: "size", site: "top", of: "length" },
        equals: { read: { type: "dimension", id: "length" } },
      },
    ],
  },
  "stairs-handrails": {
    create: () =>
      AutoMovieArchetypeStairs.create(
        {
          location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 363, column: 7 },
          ...BUILDING_INPUTS.stairs,
          steps: 4,
        },
        1,
      ),
    promises: (["left", "right"] as const).flatMap(
      (side): IArchetypePromise[] => {
        const site: string = `${side}Handrail`;
        const climbs = (
          along: "y" | "z",
          id: "riser" | "tread",
        ): IArchetypePromise => ({
          name: `the ${side} hand line climbs one ${id} for every step`,
          read: {
            type: "distance",
            from: { site, u: 0 },
            to: { site, u: 1 },
            along,
          },
          equals: { read: { type: "dimension", id }, times: 4 },
        });
        return [
          climbs("y", "riser"),
          climbs("z", "tread"),
          {
            name: `the ${side} hand line lies in the sloped rail`,
            read: { type: "distance", from: { site }, to: { site: `${side}Rail` } },
            equals: 0,
          },
        ];
      },
    ),
  },
};
