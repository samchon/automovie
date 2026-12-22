import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

const COLOR: string = "#435b64";
const SIDES = [
  { sign: -1, edge: "min" },
  { sign: 1, edge: "max" },
] as const;

/** The ribs of a front or back wall, the outer two at its ends. */
const RIBS: number = 6;

/** The ribs of a side wall, whose corners the front and back walls hold. */
const INNER_RIBS: number = 4;

/** The middle of a grip in from a side rim's end, metres: authored. */
const GRIP: number = 0.065;

/**
 * An open crate with a solid floor, ribbed walls and a rail round its rim.
 * Without hand holds its floor is its only site.
 */
export function createMoldedCrateArchetype(
  params: AutoMovieArchetypeMoldedCrate.IParams & { handHolds?: never },
  seed?: number,
): IAutoMovieModelDeclaration<
  "inside",
  AutoMovieArchetypeMoldedCrate.Dimension
>;
export function createMoldedCrateArchetype(
  params: AutoMovieArchetypeMoldedCrate.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMoldedCrate.Affordance,
  AutoMovieArchetypeMoldedCrate.Dimension
>;
export function createMoldedCrateArchetype(
  params: AutoMovieArchetypeMoldedCrate.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMoldedCrate.Affordance,
  AutoMovieArchetypeMoldedCrate.Dimension
> {
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const height = { dimension: "height" } as const;
  const mass = { dimension: "mass" } as const;
  const floor = { operator: "*", left: 0.12, right: height } as const;
  const rail = { operator: "*", left: 0.1, right: height } as const;
  const wall = {
    operator: "*",
    left: 0.06,
    right: { operator: "min", left: width, right: depth },
  } as const;
  const post = {
    operator: "-",
    left: { operator: "-", left: height, right: floor },
    right: rail,
  } as const;
  const rib = (id: string): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeMoldedCrate.Dimension> => ({
    id,
    shape: { type: "box", width: wall, height: post, depth: wall },
    color: COLOR,
  });
  const short = (size: typeof width | typeof depth, walls: number) => ({ operator: "-", left: size, right: { operator: "*", left: walls, right: wall } } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES.moldedCrate,
    draw: drawScenicContainer("moldedCrate", params, seed),
    parts: [
      {
        id: "floor",
        shape: { type: "box", width, height: floor, depth },
        color: COLOR,
      },
      ...SIDES.flatMap(({ sign }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeMoldedCrate.Dimension>[] => [
        {
          id: `rim-x-${sign}`,
          shape: { type: "box", width, height: rail, depth: wall },
          color: COLOR,
        },
        {
          id: `rim-z-${sign}`,
          shape: {
            type: "box",
            width: wall,
            height: rail,
            depth: short(depth, 2),
          },
          color: COLOR,
        },
        rib(`rib-x-${sign}`),
        rib(`rib-z-${sign}`),
      ]),
    ],
    repeats: SIDES.flatMap(({ sign, edge }): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, AutoMovieArchetypeMoldedCrate.Dimension>[] => [
      {
        parts: [`rib-x-${sign}`],
        at: { part: "floor", align: { y: "max", z: edge } },
        course: {
          type: "line",
          along: "x",
          align: "center",
          length: short(width, 1),
        },
        count: RIBS,
      },
      {
        parts: [`rib-z-${sign}`],
        at: { part: "floor", align: { x: edge, y: "max" } },
        course: {
          type: "line",
          along: "z",
          align: "center",
          length: short(depth, 1),
          space: "evenly",
        },
        // One middle rib leaves a hand's room on either side of it.
        count: params.handHolds === true ? 1 : INNER_RIBS,
        first: 1,
      },
    ]),
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...SIDES.flatMap(({ sign, edge }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeMoldedCrate.Dimension>[] => [
        {
          parent: {
            part: "floor",
            align: { y: "min", z: edge },
            offset: { y: height },
          },
          child: { part: `rim-x-${sign}`, align: { y: "max", z: edge } },
        },
        {
          parent: {
            part: "floor",
            align: { x: edge, y: "min" },
            offset: { y: height },
          },
          child: { part: `rim-z-${sign}`, align: { x: edge, y: "max" } },
        },
        {
          parent: { part: null },
          child: { part: `rib-x-${sign}`, align: { y: "min", z: edge } },
        },
        {
          parent: { part: null },
          child: { part: `rib-z-${sign}`, align: { x: edge, y: "min" } },
        },
      ]),
    ],
    sites: [
      declareScenicSupport(
        "inside",
        "floor",
        SIDES.flatMap(({ sign }) => [
          `rib-x-${sign}`,
          `rib-z-${sign}`,
        ]),
      ),
      ...(params.handHolds === true
        ? declareLiftSites<AutoMovieArchetypeMoldedCrate.Dimension>({
            parts: {
              frontLeftLift: "rim-z-1",
              frontRightLift: "rim-z--1",
              rearLeftLift: "rim-z-1",
              rearRightLift: "rim-z--1",
            },
            along: "z",
            x: { operator: "*", left: 0.5, right: wall },
            z: GRIP,
            aperture: wall,
          })
        : []),
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
