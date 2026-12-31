import { AutoMovieArchetypeStairs } from "../../templates/architecture/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWall } from "../../templates/architecture/AutoMovieArchetypeWall";
import { AutoMovieArchetypeBunkBed } from "../../templates/furniture/AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "../../templates/furniture/AutoMovieArchetypeCrib";
import { AutoMovieArchetypePlatformBed } from "../../templates/furniture/AutoMovieArchetypePlatformBed";
import { AutoMovieArchetypeSeat } from "../../templates/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../templates/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeMoldedCrate } from "../../templates/props/AutoMovieArchetypeMoldedCrate";
import type { ArchetypePoint } from "./ArchetypePoint";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { RESTING_PROMISE } from "./internal/RESTING_PROMISE";
import { WALL_INPUTS } from "./internal/WALL_INPUTS";
import { standsOnFloor } from "./internal/standsOnFloor";
import { asPartCase } from "./internal/asPartCase";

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
      ["frontLeftGrip", held[0], 1, 1],
      ["frontRightGrip", held[1], -1, 1],
      ["rearLeftGrip", held[2], 1, -1],
      ["rearRightGrip", held[3], -1, -1],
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
      asPartCase("case", AutoMovieArchetypeTable.part(
        {
          kind: "dining",
          mass: 34,
        }), { seed: 42 }),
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
      asPartCase("case", AutoMovieArchetypeSeat.part(
        {
          kind: "sofa",
          ...FURNITURE_INPUTS.seat.sofa,
          footHeight: 0.1,
        }), { seed: 31 }),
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
      asPartCase("case", AutoMovieArchetypeSeat.part(
        {
          kind: "sofa",
          ...FURNITURE_INPUTS.seat.sofa,
          footHeight: 0.02,
        }), { seed: 31 }),
    faults: true,
  },
  "seat-sofa-feet-as-tall-as-the-seat": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeSeat.part(
        {
          kind: "sofa",
          ...FURNITURE_INPUTS.seat.sofa,
          footHeight: 0.4,
        }), { seed: 31 }),
    faults: true,
  },
  "seat-bench-without-sofa-feet": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeSeat.part(
        {
          kind: "bench",
          ...FURNITURE_INPUTS.seat.bench,
          footHeight: 0.1,
        }), { seed: 31 }),
    faults: true,
  },
  "seat-armchair-lifts": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeSeat.part(
        {
          kind: "armchair",
          ...FURNITURE_INPUTS.seat.armchair,
        }), { seed: 31 }),
    promises: [
      RESTING_PROMISE,
      ...corners(["seat", "seat", "seat", "seat"], "x"),
    ],
  },
  "seat-bench-lifts": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeSeat.part(
        {
          kind: "bench",
          ...FURNITURE_INPUTS.seat.bench,
        }), { seed: 31 }),
    promises: [
      RESTING_PROMISE,
      ...corners(["seat", "seat", "seat", "seat"], "z"),
    ],
  },
  "bed-platform-on-feet": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePlatformBed.part(
        {
          kind: "single",
          ...FURNITURE_INPUTS.bed.single,
          footHeight: 0.1,
        }), { seed: 1 }),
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
        read: { type: "size", site: "frontLeftGrip", of: "length" },
        // Twice the 0.17 m from the foot end to the grip's middle.
        equals: 0.34,
        within: 1e-9,
      },
      {
        name: "the raised bed keeps its mattress top at the stated height",
        read: {
          type: "distance",
          from: { at: {} },
          to: { site: "top" },
          along: "y",
        },
        equals: { read: { type: "dimension", id: "height" } },
      },
    ],
  },
  "bed-platform-nearer-the-floor-than-a-hand": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePlatformBed.part(
        {
          kind: "single",
          ...FURNITURE_INPUTS.bed.single,
          footHeight: 0.04,
        }), { seed: 1 }),
    faults: "The back of a hand goes under the lifted edge.",
  },
  "bed-platform-that-nobody-lifts": {
    create: () =>
      asPartCase("case", AutoMovieArchetypePlatformBed.part(
        {
          kind: "single",
          ...FURNITURE_INPUTS.bed.single,
          footHeight: 0.04,
          build: { handRoom: 0.02 },
        }), { seed: 1 }),
    promises: [RESTING_PROMISE, standsOnFloor("foot-")],
  },
  "bed-bunk-lifts": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeBunkBed.part(
        {
          ...FURNITURE_INPUTS.bed.bunk,
        }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      ...corners(["base-lower", "base-lower", "base-lower", "base-lower"], "z"),
    ],
  },
  "table-altar-lifts": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeTable.part(
        {
          kind: "altar",
          mass: 145,
        }), { seed: 42 }),
    promises: [RESTING_PROMISE, ...corners(["top", "top", "top", "top"], "x")],
  },
  "bed-crib-lifts": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeCrib.part(
        {
          ...FURNITURE_INPUTS.bed.crib,
        }), { seed: 1 }),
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
      asPartCase("case", AutoMovieArchetypeCrib.part(
        {
          ...FURNITURE_INPUTS.bed.crib,
          ...{ footHeight: 0.1 },
        }), { seed: 1 }),
    faults: true,
  },
  "scenicContainer-moldedCrate-hand-holds": {
    create: () =>
      asPartCase("case", AutoMovieArchetypeMoldedCrate.part(
        {
          handHolds: true,
        }), { seed: 1 }),
    promises: [
      RESTING_PROMISE,
      ...corners(["rim-z-1", "rim-z--1", "rim-z-1", "rim-z--1"], "z"),
    ],
  },
  "wall-low-perch": {
    create: () => AutoMovieArchetypeWall.part(WALL_INPUTS.low),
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
    create: () => AutoMovieArchetypeWall.part(WALL_INPUTS.full),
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
      asPartCase("case", AutoMovieArchetypeStairs.part(
        {
          ...BUILDING_INPUTS.stairs,
          steps: 4,
        }), { seed: 1 }),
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
