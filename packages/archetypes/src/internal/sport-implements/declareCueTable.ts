import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCueTable } from "../../sport/court/AutoMovieArchetypeCueTable";
import { CUE_TABLE_BALL } from "./CUE_TABLE_BALL";
import { CUE_TABLE_MOUTH } from "./CUE_TABLE_MOUTH";

/**
 * A cabinet, the bed on it cut back at six pockets, and round the bed one rail
 * per stretch of cushion between two pockets.
 */
export function declareCueTable(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeCueTable.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCueTable.Affordance,
  AutoMovieArchetypeCueTable.Dimension
> {
  const { width, length, height, nose, rail, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeCueTable.Dimension, number>
    >;
  const cloth: string = "#3b6e3b";
  const wood: string = "#5a3a22";
  const corner: number = CUE_TABLE_MOUTH.setback;
  const side: number = CUE_TABLE_MOUTH.side;
  // The bed lies 9 cm deep in the cabinet, an authored depth no rule states.
  const drop: number = 0.09;
  const tray: number = height - drop;
  const upstand: number = drop + nose * CUE_TABLE_BALL;
  // One stretch of side cushion, from the corner pocket to the side pocket.
  const run: number = length / 2 - corner - side / 2;
  const middle: number = (length / 2 - corner + side / 2) / 2;
  const across: number = width - 2 * corner;
  const quarters = [
    { x: -1, z: -1, bed: "bed-side--1--1", rail: "rail-right" },
    { x: -1, z: 1, bed: "bed-side--1-1", rail: "rail-right-foot" },
    { x: 1, z: -1, bed: "bed-side-1--1", rail: "rail-left" },
    { x: 1, z: 1, bed: "bed-side-1-1", rail: "rail-left-foot" },
  ] as const;
  const ends = [
    { name: "rail-head", z: -1 },
    { name: "rail-foot", z: 1 },
  ] as const;
  const pockets = [
    ["headLeftPocket", (width - corner) / 2, -(length - corner) / 2],
    ["headRightPocket", -(width - corner) / 2, -(length - corner) / 2],
    ["leftPocket", width / 2, 0],
    ["rightPocket", -width / 2, 0],
    ["footLeftPocket", (width - corner) / 2, (length - corner) / 2],
    ["footRightPocket", -(width - corner) / 2, (length - corner) / 2],
  ] as const;
  const up = { x: 0, y: 1, z: 0 } as const;
  return {
    id,
    name: "pool table",
    dimensions,
    parts: [
      {
        id: "cabinet",
        color: "#28352b",
        shape: {
          type: "box",
          width: width + 2 * rail,
          height: tray,
          depth: length + 2 * rail,
        },
      },
      {
        id: "bed-center",
        color: cloth,
        shape: { type: "box", width: across, height: drop, depth: length },
      },
      ...quarters.flatMap((quarter): IAutoMovieModelElement[] => [
        {
          id: quarter.bed,
          color: cloth,
          shape: { type: "box", width: corner, height: drop, depth: run },
        },
        {
          id: quarter.rail,
          color: wood,
          shape: { type: "box", width: rail, height: upstand, depth: run },
        },
      ]),
      ...ends.map(
        ({ name }): IAutoMovieModelElement => ({
          id: name,
          color: wood,
          shape: { type: "box", width: across, height: upstand, depth: rail },
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cabinet", align: { y: "min" } },
      },
      {
        parent: { part: "cabinet", align: { y: "max" } },
        child: { part: "bed-center", align: { y: "min" } },
      },
      ...quarters.flatMap((quarter): IAutoMovieModelConnection[] => [
        {
          parent: {
            part: "cabinet",
            align: { y: "max" },
            offset: {
              x: (quarter.x * (width - corner)) / 2,
              z: quarter.z * middle,
            },
          },
          child: { part: quarter.bed, align: { y: "min" } },
        },
        {
          parent: {
            part: "cabinet",
            align: { y: "max" },
            offset: {
              x: (quarter.x * (width + rail)) / 2,
              z: quarter.z * middle,
            },
          },
          child: { part: quarter.rail, align: { y: "min" } },
        },
      ]),
      ...ends.map(
        ({ name, z }): IAutoMovieModelConnection => ({
          parent: {
            part: "cabinet",
            align: { y: "max" },
            offset: { z: (z * (length + rail)) / 2 },
          },
          child: { part: name, align: { y: "min" } },
        }),
      ),
    ],
    sites: [
      ...pockets.map(
        ([
          name,
          x,
          z,
        ]): IAutoMovieModelSite<AutoMovieArchetypeCueTable.Affordance> => ({
          id: name,
          kind: "socket",
          at: { part: null, offset: { x, y: height, z } },
        }),
      ),
      {
        id: "bed",
        kind: "surface",
        at: { part: "bed-center", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "leftRail",
        kind: "ledge",
        at: {
          part: "rail-left",
          align: { x: "min", y: "max" },
          facing: { out: up, along: { x: 0, y: 0, z: -1 } },
        },
        length: run,
      },
      {
        id: "rightRail",
        kind: "ledge",
        at: {
          part: "rail-right",
          align: { x: "max", y: "max" },
          facing: { out: up, along: { x: 0, y: 0, z: 1 } },
        },
        length: run,
      },
      {
        id: "headRail",
        kind: "ledge",
        at: {
          part: "rail-head",
          align: { y: "max", z: "max" },
          facing: { out: up, along: { x: -1, y: 0, z: 0 } },
        },
        length: across,
      },
      {
        id: "footRail",
        kind: "ledge",
        at: {
          part: "rail-foot",
          align: { y: "max", z: "min" },
          facing: { out: up, along: { x: 1, y: 0, z: 0 } },
        },
        length: across,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
