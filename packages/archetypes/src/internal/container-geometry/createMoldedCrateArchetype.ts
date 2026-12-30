import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeMoldedCrate } from "../../models/props/container/AutoMovieArchetypeMoldedCrate";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { declareLiftSites } from "../furniture-geometry/declareLiftSites";
import { MOLDED_CRATE_BUILD } from "./MOLDED_CRATE_BUILD";
import { MOLDED_CRATE_COLORS } from "./MOLDED_CRATE_COLORS";
import { SCENIC_CONTAINER_NAMES } from "./SCENIC_CONTAINER_NAMES";
import { SCENIC_CONTAINER_UNITS } from "./SCENIC_CONTAINER_UNITS";
import { declareScenicSupport } from "./declareScenicSupport";
import { drawScenicContainer } from "./drawScenicContainer";

const SIDES = [
  { sign: -1, edge: "min" },
  { sign: 1, edge: "max" },
] as const;

/**
 * An open crate with a solid floor, ribbed walls and a rail round its rim.
 * Without hand holds its floor is its only site. With them each side wall opens
 * between the rim and a sill, over the ribs that carry it.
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
  const build = { ...MOLDED_CRATE_BUILD, ...params.build };
  const { crate: color } = { ...MOLDED_CRATE_COLORS, ...params.colors };
  const { hold } = build;
  const breadth = hold.breadth ?? scaled<never>(2, hold.fromEnd);
  const held = params.handHolds === true;
  const floor = { operator: "*", left: build.floor, right: height } as const;
  const rail = { operator: "*", left: build.rail, right: height } as const;
  const wall = {
    operator: "*",
    left: build.wall,
    right: { operator: "min", left: width, right: depth },
  } as const;
  const post = {
    operator: "-",
    left: { operator: "-", left: height, right: floor },
    right: rail,
  } as const;
  /** A side wall's rib, which ends under the sill where a hand goes through. */
  const low = held
    ? ({
        operator: "-",
        left: post,
        right: sum<never>(hold.height, hold.sill),
      } as const)
    : post;
  const rib = (
    id: string,
    tall: typeof low | number,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeMoldedCrate.Dimension> => ({
    id,
    shape: { type: "box", width: wall, height: tall, depth: wall },
    color,
  });
  const belowRim = (down: number) => ({
    operator: "-",
    left: { operator: "-", left: height, right: rail },
    right: down,
  } as const);
  const short = (size: typeof width | typeof depth, walls: number) => ({
    operator: "-",
    left: size,
    right: { operator: "*", left: walls, right: wall },
  } as const);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "scenicContainer",
    name: SCENIC_CONTAINER_NAMES.moldedCrate,
    draw: {
      ...drawScenicContainer("moldedCrate", params, seed),
      units: { ...SCENIC_CONTAINER_UNITS, ribHeight: "m", handSpace: "m" },
      laws: held ? {
        ribHeight: low,
        handSpace: difference(
          difference(scaled(0.5, depth), scaled(1.5, wall)),
          sum<never>(hold.fromEnd, scaled(0.5, breadth)),
        ),
      } : {},
      constraints: held
        ? [
            {
              terms: { ribHeight: 1 },
              minimum: 0,
              reason: "The hand holds open the side walls above the floor.",
            },
            {
              // Half the side rim, less the wall at its end and half the post.
              terms: { handSpace: 1 },
              minimum: 0,
              reason: "Two hands fit side by side under a side rim.",
            },
          ]
        : [],
    },
    parts: [
      {
        id: "floor",
        shape: { type: "box", width, height: floor, depth },
        color,
      },
      ...SIDES.flatMap((
        { sign },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeMoldedCrate.Dimension>[] => [
        {
          id: `rim-x-${sign}`,
          shape: { type: "box", width, height: rail, depth: wall },
          color,
        },
        {
          id: `rim-z-${sign}`,
          shape: {
            type: "box",
            width: wall,
            height: rail,
            depth: short(depth, 2),
          },
          color,
        },
        rib(`rib-x-${sign}`, post),
        rib(`rib-z-${sign}`, low),
        ...(held
          ? [
              {
                id: `sill-z-${sign}`,
                shape: {
                  type: "box",
                  width: wall,
                  height: hold.sill,
                  depth: short(depth, 2),
                },
                color,
              } as const,
              // One middle post leaves a hand's room on either side of it.
              rib(`post-z-${sign}`, hold.height),
            ]
          : []),
      ]),
    ],
    repeats: SIDES.flatMap((
      { sign, edge },
    ): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, AutoMovieArchetypeMoldedCrate.Dimension>[] => [
      {
        parts: [`rib-x-${sign}`],
        at: { part: "floor", align: { y: "max", z: edge } },
        course: {
          type: "line",
          along: "x",
          align: "center",
          length: short(width, 1),
        },
        count: build.ribs,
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
        count: build.sideRibs,
        first: 1,
      },
    ]),
    connections: [
      { parent: { part: null }, child: { part: "floor", align: { y: "min" } } },
      ...SIDES.flatMap((
        { sign, edge },
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeMoldedCrate.Dimension>[] => [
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
        ...(held
          ? ([
              [`post-z-${sign}`, 0],
              [`sill-z-${sign}`, hold.height],
            ] as const).map(
              (
                [part, down],
              ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeMoldedCrate.Dimension> => ({
                parent: {
                  part: "floor",
                  align: { x: edge, y: "min" },
                  offset: { y: belowRim(down) },
                },
                child: { part, align: { x: edge, y: "max" } },
              }),
            )
          : []),
      ]),
    ],
    sites: touching([
      declareScenicSupport(
        "inside",
        "floor",
        SIDES.flatMap(({ sign }) => [
          `rib-x-${sign}`,
          `rib-z-${sign}`,
        ]),
      ),
      ...(held
        ? declareLiftSites<AutoMovieArchetypeMoldedCrate.Dimension>({
            parts: {
              frontLeftGrip: "rim-z-1",
              frontRightGrip: "rim-z--1",
              rearLeftGrip: "rim-z-1",
              rearRightGrip: "rim-z--1",
            },
            along: "z",
            x: { operator: "*", left: 0.5, right: wall },
            z: hold.fromEnd,
            aperture: wall,
            length: breadth,
          })
        : []),
    ]),
    ...(held
      ? {
          rig: {
            symmetries: sidesAlike([
              ["frontLeftGrip", "frontRightGrip"],
              ["rearLeftGrip", "rearRightGrip"],
            ]),
          },
        }
      : {}),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
