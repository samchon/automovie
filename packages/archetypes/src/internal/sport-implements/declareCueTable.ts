import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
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
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeCueTable.Dimension, number>
  >;
  const { width, length, rail, mass } = values;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeCueTable.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const cloth: string = "#3b6e3b";
  const wood: string = "#5a3a22";
  const corner: number = CUE_TABLE_MOUTH.setback;
  const side: number = CUE_TABLE_MOUTH.side;
  // The bed lies 9 cm deep in the cabinet, an authored depth no rule states.
  const drop: number = 0.09;
  const tray: number = sum(
    { factor: 1, powers: { height: 1 } },
    { factor: -drop },
  );
  const upstand: number = sum(
    { factor: CUE_TABLE_BALL, powers: { nose: 1 } },
    { factor: drop },
  );
  // One stretch of side cushion, from the corner pocket to the side pocket.
  const run: number = sum(
    { factor: 0.5, powers: { length: 1 } },
    { factor: -(corner + side / 2) },
  );
  const across: number = sum(
    { factor: 1, powers: { width: 1 } },
    { factor: -2 * corner },
  );
  const outerWidth: number = sum(
    { factor: 1, powers: { width: 1 } },
    { factor: 2, powers: { rail: 1 } },
  );
  const outerLength: number = sum(
    { factor: 1, powers: { length: 1 } },
    { factor: 2, powers: { rail: 1 } },
  );
  // Each pocket's place to one side or end of the bed's middle.
  const sideX = (toward: number): number =>
    sum({ factor: toward * 0.5, powers: { width: 1 } });
  const cornerX = (toward: number): number =>
    sum(
      { factor: toward * 0.5, powers: { width: 1 } },
      { factor: toward * (-corner / 2) },
    );
  const cornerZ = (toward: number): number =>
    sum(
      { factor: toward * 0.5, powers: { length: 1 } },
      { factor: toward * (-corner / 2) },
    );
  // Each stretch begins at its side pocket's mouth and ends at the corner
  // pocket's.
  const quarters = [
    {
      x: -1,
      z: -1,
      outer: "min",
      near: "max",
      bed: "bed-side--1--1",
      rail: "rail-right",
    },
    {
      x: -1,
      z: 1,
      outer: "min",
      near: "min",
      bed: "bed-side--1-1",
      rail: "rail-right-foot",
    },
    {
      x: 1,
      z: -1,
      outer: "max",
      near: "max",
      bed: "bed-side-1--1",
      rail: "rail-left",
    },
    {
      x: 1,
      z: 1,
      outer: "max",
      near: "min",
      bed: "bed-side-1-1",
      rail: "rail-left-foot",
    },
  ] as const;
  const ends = [
    { name: "rail-head", edge: "min" },
    { name: "rail-foot", edge: "max" },
  ] as const;
  const pockets = [
    ["headLeftPocket", cornerX(1), cornerZ(-1)],
    ["headRightPocket", cornerX(-1), cornerZ(-1)],
    ["leftPocket", sideX(1), 0],
    ["rightPocket", sideX(-1), 0],
    ["footLeftPocket", cornerX(1), cornerZ(1)],
    ["footRightPocket", cornerX(-1), cornerZ(1)],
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
          width: outerWidth,
          height: tray,
          depth: outerLength,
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
          // The rail stands on the cabinet's edge, its stretch beginning at the
          // side pocket's mouth.
          parent: {
            part: "cabinet",
            align: { x: quarter.outer, y: "max" },
            offset: { z: (quarter.z * side) / 2 },
          },
          child: {
            part: quarter.rail,
            align: { x: quarter.outer, y: "min", z: quarter.near },
          },
        },
        {
          // The bed's side lies against the rail's inner face.
          parent: {
            part: quarter.rail,
            align: { x: quarter.outer === "max" ? "min" : "max", y: "min" },
          },
          child: {
            part: quarter.bed,
            align: { x: quarter.outer, y: "min" },
          },
        },
      ]),
      ...ends.map(
        ({ name, edge }): IAutoMovieModelConnection => ({
          parent: { part: "cabinet", align: { y: "max", z: edge } },
          child: { part: name, align: { y: "min", z: edge } },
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
          at: { part: "bed-center", align: { y: "max" }, offset: { x, z } },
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
