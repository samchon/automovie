import { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";
import { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { AutoMovieArchetypeSeat } from "../../models/furniture/AutoMovieArchetypeSeat";
import { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";
import type { ArchetypePoint } from "./ArchetypePoint";
import type { IArchetypeCase } from "./IArchetypeCase";
import { BUILDING_INPUTS } from "./internal/BUILDING_INPUTS";
import { FURNITURE_INPUTS } from "./internal/FURNITURE_INPUTS";
import { WALL_INPUTS } from "./internal/WALL_INPUTS";
import type { IArchetypePromise } from "./IArchetypePromise";

/** A grip under a corner faces down and lies flush with the part's underside. */
function underside(site: string, corner: ArchetypePoint): IArchetypePromise[] {
  return [
    {
      name: `the ${site} grip lies on the underside`,
      read: { type: "distance", from: corner, to: { site }, along: "y" },
      equals: 0,
      within: 1e-9,
    },
    {
      name: `the ${site} grip faces down`,
      read: { type: "angle", from: { site, axis: "y" }, to: "y" },
      equals: 180,
      within: 1e-6,
    },
  ];
}

/**
 * The corner lift grips of heavy furniture, the perch edges of tables and low
 * walls and the hand lines of stair rails.
 */
export const furnitureLiftCases: Readonly<Record<string, IArchetypeCase>> = {
  "table-lift-perch": {
    create: () =>
      AutoMovieArchetypeTable.create(
        { location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 39, column: 7 }, kind: "dining", mass: 34 },
        42,
      ),
    promises: [
      ...underside("frontLeftLift", { parts: ["top"], align: { x: "max", y: "min", z: "max" } }),
      ...underside("frontRightLift", { parts: ["top"], align: { x: "min", y: "min", z: "max" } }),
      ...underside("rearLeftLift", { parts: ["top"], align: { x: "max", y: "min", z: "min" } }),
      ...underside("rearRightLift", { parts: ["top"], align: { x: "min", y: "min", z: "min" } }),
      {
        name: "the perch edge is the middle of the front edge of the top",
        read: { type: "distance", from: { site: "perchEdge" }, to: { parts: ["top"], align: { x: "center", y: "max", z: "max" } } },
        equals: 0,
        within: 1e-9,
      },
    ],
  },
  "seat-sofa-lifts": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 58, column: 7 }, kind: "sofa", ...FURNITURE_INPUTS.seat.sofa },
        31,
      ),
    promises: [
      ...underside("frontLeftLift", { parts: ["plinth"], align: { x: "max", y: "min", z: "max" } }),
      ...underside("rearRightLift", { parts: ["plinth"], align: { x: "min", y: "min", z: "min" } }),
    ],
  },
  "seat-armchair-lifts": {
    create: () =>
      AutoMovieArchetypeSeat.create(
        { location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 69, column: 7 }, kind: "armchair", ...FURNITURE_INPUTS.seat.armchair },
        31,
      ),
    promises: [
      ...underside("frontRightLift", { parts: ["seat"], align: { x: "min", y: "min", z: "max" } }),
      ...underside("rearLeftLift", { parts: ["seat"], align: { x: "max", y: "min", z: "min" } }),
    ],
  },
  "bed-platform-lifts": {
    create: () =>
      AutoMovieArchetypeBed.create(
        { location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 80, column: 7 }, kind: "single", ...FURNITURE_INPUTS.bed.single },
        1,
      ),
    promises: [
      ...underside("frontLeftLift", { parts: ["base"], align: { x: "max", y: "min", z: "max" } }),
      ...underside("rearRightLift", { parts: ["base"], align: { x: "min", y: "min", z: "min" } }),
    ],
  },
  "scenicContainer-moldedCrate-lifts": {
    create: () =>
      AutoMovieArchetypeMoldedCrate.create(
        { location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 91, column: 7 } },
        1,
      ),
    promises: [
      ...underside("frontLeftLift", { parts: ["rim-z-1"], align: { y: "min", z: "max" } }),
      ...underside("rearRightLift", { parts: ["rim-z--1"], align: { y: "min", z: "min" } }),
    ],
  },
  "wall-low-perch": {
    create: () => AutoMovieArchetypeWall.create(WALL_INPUTS.low),
    promises: [
      {
        name: "the perch edge is the front edge of the low wall's seat",
        read: { type: "distance", from: { site: "seat" }, to: { site: "perchEdge" } },
        equals: 0,
        within: 1e-9,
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
        within: 1e-9,
      },
    ],
  },
  "stairs-handrails": {
    create: () =>
      AutoMovieArchetypeStairs.create(
        { location: { file: "src/executable/cases/furnitureLiftCases.ts", line: 124, column: 7 }, ...BUILDING_INPUTS.stairs, steps: 4 },
        1,
      ),
    promises: (["left", "right"] as const).map(
      (side): IArchetypePromise => ({
        name: `the ${side} hand line is as long as the sloped rail`,
        read: { type: "size", site: `${side}Handrail`, of: "length" },
        equals: { read: { type: "size", site: `${side}Rail`, of: "length" } },
        within: 1e-9,
      }),
    ),
  },
};
