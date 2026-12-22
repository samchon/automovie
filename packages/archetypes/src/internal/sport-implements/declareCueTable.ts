import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { CUE_TABLE_MOUTH } from "./CUE_TABLE_MOUTH";

/**
 * A cabinet, the bed on it cut back at six pockets, and round the bed one rail
 * per stretch of cushion between two pockets.
 */
export function declareCueTable(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeCueTable.Dimension>,
  params: AutoMovieArchetypeCueTable.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCueTable.Affordance,
  AutoMovieArchetypeCueTable.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const rail = { dimension: "rail" } as const;
  const mass = { dimension: "mass" } as const;
  const cloth: string = "#3b6e3b";
  const wood: string = "#5a3a22";
  // The mouth lies at 45 degrees across the square corner.
  const corner: number = CUE_TABLE_MOUTH.corner * Math.SQRT1_2;
  const side: number = CUE_TABLE_MOUTH.side;
  // The bed lies 9 cm deep in the cabinet, an authored depth no rule states.
  const drop: number = 0.09;
  const tray = ({ operator: "+", left: { dimension: "height" }, right: -drop } as const);
  const upstand = {
    operator: "+",
    left: { operator: "*", left: { dimension: "nose" }, right: { dimension: "ballDiameter" } },
    right: drop,
  } as const;
  // One stretch of side cushion, from the corner pocket to the side pocket.
  const run = ({ operator: "+", left: { operator: "*", left: { dimension: "length" }, right: 0.5 }, right: -(corner + side / 2) } as const);
  const across = ({ operator: "+", left: { dimension: "width" }, right: -2 * corner } as const);
  const outerWidth = ({ operator: "+", left: { dimension: "width" }, right: { operator: "*", left: { dimension: "rail" }, right: 2 } } as const);
  const outerLength = ({ operator: "+", left: { dimension: "length" }, right: { operator: "*", left: { dimension: "rail" }, right: 2 } } as const);
  // Each pocket's place to one side or end of the bed's middle.
  const sideX = (toward: number) => ({ operator: "*", left: { dimension: "width" }, right: toward * 0.5 } as const);
  const cornerX = (toward: number) => ({ operator: "+", left: { operator: "*", left: { dimension: "width" }, right: toward * 0.5 }, right: toward * (-corner / 2) } as const);
  const cornerZ = (toward: number) => ({ operator: "+", left: { operator: "*", left: { dimension: "length" }, right: toward * 0.5 }, right: toward * (-corner / 2) } as const);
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
    type: "model",
    location: params.location,
    id: params.id ?? "cueTable",
    name: "pool table",
    draw,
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
      ...quarters.flatMap((quarter): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeCueTable.Dimension>[] => [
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
        ({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeCueTable.Dimension> => ({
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
      ...quarters.flatMap((quarter): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeCueTable.Dimension>[] => [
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
        ({ name, edge }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeCueTable.Dimension> => ({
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
        ]): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeCueTable.Affordance>, AutoMovieArchetypeCueTable.Dimension> => ({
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
