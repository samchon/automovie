import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCueTable } from "../../models/sport/court/AutoMovieArchetypeCueTable";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A cabinet with a bag hung in each of its six holes, the bed on it cut back at
 * the pockets, and round the bed one rail per stretch of cushion between two
 * pockets.
 */
export function declareCueTable(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeCueTable.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCueTable.Affordance, Dimension> {
  const colors = { ...SPORT_COLORS.cueTable, ...params.colors };
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const rail = { dimension: "rail" } as const;
  const mass = { dimension: "mass" } as const;
  // The mouth lies at 45 degrees across the square corner it cuts.
  const corner = { dimension: "cut" } as const;
  const side = quantity<Dimension>("sideMouth");
  const drop = quantity<Dimension>("bedDepth");
  const pocket = quantity<Dimension>("pocket");
  const bagWall = quantity<Dimension>("bagWall");
  const bagDepth = quantity<Dimension>("bagDepth");
  const tray = difference(quantity<Dimension>("height"), drop);
  const upstand = {
    operator: "+",
    left: {
      operator: "*",
      left: { dimension: "nose" },
      right: { dimension: "ballDiameter" },
    },
    right: drop,
  } as const;
  // One stretch of side cushion, from the corner pocket to the side pocket.
  const run = difference(scaled(0.5, length), sum(corner, scaled(0.5, side)));
  const across = ({
    operator: "-",
    left: { dimension: "width" },
    right: { operator: "*", left: 2, right: corner },
  } as const);
  const outerWidth = ({
    operator: "+",
    left: { dimension: "width" },
    right: { operator: "*", left: { dimension: "rail" }, right: 2 },
  } as const);
  const outerLength = ({
    operator: "+",
    left: { dimension: "length" },
    right: { operator: "*", left: { dimension: "rail" }, right: 2 },
  } as const);
  // Each pocket's place to one side or end of the bed's middle.
  const sideX = (toward: number) => ({
    operator: "*",
    left: { dimension: "width" },
    right: { operator: "*" as const, left: toward, right: 0.5 },
  } as const);
  const cornerX = (toward: number) => ({
    operator: "*",
    left: { operator: "*" as const, left: toward, right: 0.5 },
    right: { operator: "-", left: width, right: corner },
  } as const);
  const cornerZ = (toward: number) => ({
    operator: "*",
    left: { operator: "*" as const, left: toward, right: 0.5 },
    right: { operator: "-", left: length, right: corner },
  } as const);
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
  const halfWidth = scaled(0.5, outerWidth);
  const halfLength = scaled(0.5, outerLength);
  const edge = (toward: "min" | "max", half: Bind<number>): Bind<number> =>
    toward === "max" ? half : scaled(-1, half);
  const up = { x: 0, y: 1, z: 0 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cueTable",
    name: "pool table",
    draw,
    parts: [
      {
        // Seen from above, with a hole through it at every pocket.
        id: "cabinet",
        color: colors.cabinet,
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, halfWidth), y: scaled(-1, halfLength) },
            { x: halfWidth, y: scaled(-1, halfLength) },
            { x: halfWidth, y: halfLength },
            { x: scaled(-1, halfWidth), y: halfLength },
          ],
          holes: pockets.map(([, x, z]) => [
            {
              center: { x, y: z },
              radii: { x: pocket, y: pocket },
              from: 0,
              to: 360,
            },
          ]),
          depth: tray,
        },
      },
      ...pockets.flatMap(([name]): Node<IAutoMovieModelElement>[] => [
        {
          id: `${name}BagFloor`,
          color: colors.bags,
          surface: "leather",
          shape: {
            type: "tube",
            stations: [
              { y: 0, outer: pocket },
              { y: bagWall, outer: pocket },
            ],
          },
        },
        {
          id: `${name}Bag`,
          color: colors.bags,
          surface: "leather",
          shape: {
            type: "tube",
            stations: [
              { y: bagWall, outer: pocket, inner: difference(pocket, bagWall) },
              { y: bagDepth, outer: pocket, inner: difference(pocket, bagWall) },
            ],
          },
        },
      ]),
      {
        id: "bed-center",
        color: colors.cloth,
        shape: { type: "box", width: across, height: drop, depth: length },
      },
      ...quarters.flatMap((
        quarter,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeCueTable.Dimension>[] => [
        {
          id: quarter.bed,
          color: colors.cloth,
          shape: { type: "box", width: corner, height: drop, depth: run },
        },
        {
          id: quarter.rail,
          color: colors.rails,
          shape: { type: "box", width: rail, height: upstand, depth: run },
        },
      ]),
      ...ends.map(
        (
          { name },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeCueTable.Dimension> => ({
          id: name,
          color: colors.rails,
          shape: { type: "box", width: across, height: upstand, depth: rail },
        }),
      ),
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, tray) },
          turn: { x: 90 },
        },
        child: { part: "cabinet" },
      },
      ...pockets.flatMap(([name, x, z]): Node<IAutoMovieModelConnection>[] =>
        [`${name}BagFloor`, `${name}Bag`].map((part) => ({
          parent: {
            part: null,
            offset: { x, y: difference(tray, bagDepth), z },
          },
          child: { part },
        })),
      ),
      {
        parent: { part: null, offset: { y: tray } },
        child: { part: "bed-center", align: { y: "min" } },
      },
      ...quarters.flatMap((
        quarter,
      ): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeCueTable.Dimension>[] => [
        {
          // The rail stands on the cabinet's edge, its stretch beginning at the
          // side pocket's mouth.
          parent: {
            part: null,
            offset: {
              x: edge(quarter.outer, halfWidth),
              y: tray,
              z: scaled(scaled<Dimension>(0.5, quarter.z), side),
            },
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
        ({ name, edge: toward }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            offset: { y: tray, z: edge(toward, halfLength) },
          },
          child: { part: name, align: { y: "min", z: toward } },
        }),
      ),
    ],
    relations: [
      {
        type: "inside",
        things: pockets.flatMap(([name]) => [`${name}Bag`, `${name}BagFloor`]),
        of: "cabinet",
      },
    ],
    sites: touching([
      ...pockets.map(
        ([
          name,
          x,
          z,
        ]): IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypeCueTable.Affordance>, AutoMovieArchetypeCueTable.Dimension> => ({
          id: name,
          at: { part: "bed-center", align: { y: "max" }, offset: { x, z } },
        }),
      ),
      {
        id: "top",
        at: { part: "bed-center", align: { y: "max" } },
        width,
        depth: length,
      },
      {
        id: "leftRail",
        at: {
          part: "rail-left",
          align: { x: "min", y: "max" },
          facing: { out: up, along: { x: 0, y: 0, z: -1 } },
        },
        length: run,
      },
      {
        id: "rightRail",
        at: {
          part: "rail-right",
          align: { x: "max", y: "max" },
          facing: { out: up, along: { x: 0, y: 0, z: 1 } },
        },
        length: run,
      },
      {
        id: "headRail",
        at: {
          part: "rail-head",
          align: { y: "max", z: "max" },
          facing: { out: up, along: { x: -1, y: 0, z: 0 } },
        },
        length: across,
      },
      {
        id: "footRail",
        at: {
          part: "rail-foot",
          align: { y: "max", z: "min" },
          facing: { out: up, along: { x: 1, y: 0, z: 0 } },
        },
        length: across,
      },
    ]),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
type Dimension = AutoMovieArchetypeCueTable.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
