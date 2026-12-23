import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { BOX_UNITS } from "./BOX_UNITS";
import { declareBoxFlaps } from "./declareBoxFlaps";

/** A side handle's bar radius, length and distance from the wall, metres. */
const BAR_RADIUS: number = 0.018;
const BAR_LENGTH: number = 0.22;
const BAR_STAND: number = 0.065;
const MOUNT_RADIUS: number = 0.012;
const BAR: string = "#8e633c";

const SIDES = [
  { id: "left", edge: "max", out: 1 },
  { id: "right", edge: "min", out: -1 },
] as const;
const ENDS: readonly number[] = [-1, 1];

/** A cardboard carton, plain or with a round handle on each side. */
export function createBoxArchetype(
  params: AutoMovieArchetypeBox.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBox.Affordance,
  AutoMovieArchetypeBox.Dimension
> {
  const { location, id, sideHandles, flaps, load, rating, ...fixed } = params;
  const flapped = flaps === undefined ? undefined : declareBoxFlaps();
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const gross = load === undefined ? { dimension: "mass" } as const : {
    operator: "+",
    left: { dimension: "mass" },
    right: { dimension: "load" },
  } as const;
  const bars: boolean = sideHandles === true;
  const board = { dimension: "board" } as const;
  // What the carton holds fills a solid one and lies on a hollow one's floor.
  const held = flapped === undefined
    ? ({ within: "box", shape: { type: "box", width, height, depth } } as const)
    : ({ within: "boxFloor", shape: floorOf(width, depth, board) } as const);
  return {
    type: "model",
    location,
    id: id ?? "box",
    name: "cardboard box",
    draw: {
      family: "box",
      units: BOX_UNITS,
      seed,
      fixed: {
        ...fixed,
        load,
        rating,
        ...(flaps !== undefined
          ? { board: flaps.board, minorReach: flaps.minorReach }
          : {}),
      },
      constraints: [
        ...(rating !== undefined && load !== undefined
          ? [
              {
                terms: { rating: 1, load: -1 },
                minimum: 0,
                reason: "The contents stay within the carton's rating.",
              },
            ]
          : []),
        ...(flaps !== undefined
          ? [
              {
                terms: { width: 1, minorReach: -2, board: -2 },
                minimum: 0,
                reason: "The inner flaps do not meet across the width.",
              },
              {
                terms: { height: 1, board: -4 },
                minimum: 0,
                reason: "The walls stand taller than the flaps over them.",
              },
              {
                terms: { depth: 1, board: -4 },
                minimum: 0,
                reason: "The walls stand apart around the hollow.",
              },
            ]
          : []),
      ],
      limits: {
        ...(flaps !== undefined
          ? {
              board: { ...LENGTH, source: "Corrugated board thickness." },
              minorReach: {
                ...LENGTH,
                source: "Reach of the inner side flaps over the top.",
              },
            }
          : {}),
        width: LENGTH,
        height: bars ? { ...LENGTH, minimum: 2 * MOUNT_RADIUS } : LENGTH,
        depth: bars ? { ...LENGTH, minimum: BAR_LENGTH + 2 * MOUNT_RADIUS } : LENGTH,
        mass: { ...LENGTH, unit: "kg", source: "Empty carton and installed hardware." },
        load: {
          minimum: 0, maximum: null, unit: "kg",
          source: "A carton holds nothing or something.",
        },
        rating: {
          minimum: 0, maximum: null, open: "minimum", unit: "kg",
          source: "A carton's rating admits some contents.",
        },
      },
    },
    parts: [
      ...(flapped === undefined
        ? [
            {
              id: "box",
              shape: { type: "box" as const, width, height, depth },
              color: "#b98d5b",
            },
          ]
        : declareHollowCarton()),
      ...(load === undefined
        ? []
        : [
            {
              id: "contents",
              shape: held.shape,
              mass: { dimension: "load" as const },
              opacity: 0,
            },
          ]),
      ...(flapped === undefined ? [] : flapped.parts),
      ...(bars ? SIDES.flatMap(declareBar) : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "box", align: { y: "min" } } },
      ...(load === undefined
        ? []
        : [{ parent: { part: held.within }, child: { part: "contents" } }]),
      ...(flapped === undefined
        ? []
        : [
            {
              parent: { part: null },
              child: { part: "boxFloor", align: { y: "min" as const } },
            },
            ...flapped.connections,
          ]),
    ],
    ...(flapped === undefined ? {} : { joints: flapped.joints }),
    sites: [
      ...(flapped === undefined ? [] : flapped.sites),
      ...SIDES.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeBox.Affordance>,
          AutoMovieArchetypeBox.Dimension
        > => {
          const facing = {
            out: { x: side.out, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          };
          return bars
            ? {
                id: side.id,
                kind: "handle",
                symmetry: "round",
                at: { part: `${side.id}-handle`, axes: "model", facing },
                grip: "power",
                aperture: 2 * BAR_RADIUS,
                length: BAR_LENGTH,
              }
            : {
                id: side.id,
                kind: "handle",
                symmetry: "none",
                at:
                  flapped === undefined
                    ? { part: "box", align: { x: side.edge }, facing }
                    : {
                        part: null,
                        offset: {
                          x: halfOf(width, side.out),
                          y: halfOf(height, 1),
                        },
                        facing,
                      },
                grip: "two-hand",
                length: depth,
              };
        },
      ),
      flapped === undefined
        ? {
            id: "top",
            kind: "stack-top",
            at: { part: "box", align: { y: "max" } },
          }
        : {
            id: "top",
            kind: "stack-top",
            at: { part: null, offset: { y: height } },
            extent: [
              { x: halfOf(width, -1), y: 0, z: halfOf(depth, -1) },
              { x: halfOf(width, 1), y: 0, z: halfOf(depth, -1) },
              { x: halfOf(width, 1), y: 0, z: halfOf(depth, 1) },
              { x: halfOf(width, -1), y: 0, z: halfOf(depth, 1) },
            ],
          },
      {
        id: "front",
        kind: "surface",
        at: {
          ...(flapped === undefined
            ? { part: "box", align: { z: "max" as const } }
            : {
                part: null,
                offset: { y: halfOf(height, 1), z: halfOf(depth, 1) },
              }),
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
    ],
    physics: {
      mass: gross,
      material: "paper",
    },
  };
}

/** The board that closes a hollow carton's bottom inside its walls. */
function floorOf(
  width: IAutoMovieModelDeclaration.IQuantity<AutoMovieArchetypeBox.Dimension>,
  depth: IAutoMovieModelDeclaration.IQuantity<AutoMovieArchetypeBox.Dimension>,
  board: IAutoMovieModelDeclaration.IQuantity<AutoMovieArchetypeBox.Dimension>,
) {
  return {
    type: "box",
    width: difference(width, scaled(2, board)),
    height: board,
    depth: difference(depth, scaled(2, board)),
  } as const;
}

/** Half a named dimension, signed. */
function halfOf(
  dimension: IAutoMovieModelDeclaration.IQuantity<AutoMovieArchetypeBox.Dimension>,
  sign: number,
): IAutoMovieModelDeclaration.IArithmetic<AutoMovieArchetypeBox.Dimension> {
  return scaled(sign * 0.5, dimension);
}

/**
 * The open carton under its flaps: four walls of one loft, their height short of
 * the flaps, and a floor inside them.
 */
function declareHollowCarton(): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelElement,
  AutoMovieArchetypeBox.Dimension
>[] {
  const board = quantity<AutoMovieArchetypeBox.Dimension>("board");
  const width = quantity<AutoMovieArchetypeBox.Dimension>("width");
  const height = quantity<AutoMovieArchetypeBox.Dimension>("height");
  const depth = quantity<AutoMovieArchetypeBox.Dimension>("depth");
  const walls = difference<AutoMovieArchetypeBox.Dimension>(
    height,
    scaled(2, board),
  );
  const ring = (
    y: IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeBox.Dimension>,
    inset: IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeBox.Dimension>,
  ) => {
    const x = difference(scaled(0.5, width), inset);
    const z = difference(scaled(0.5, depth), inset);
    return [
      { x: scaled(-1, x), y, z: scaled(-1, z) },
      { x, y, z: scaled(-1, z) },
      { x, y, z },
      { x: scaled(-1, x), y, z },
    ];
  };
  return [
    {
      id: "box",
      shape: {
        type: "loft",
        closed: true,
        outer: [ring(0, 0), ring(walls, 0)],
        inner: [ring(0, board), ring(walls, board)],
      },
      color: "#b98d5b",
      surface: "paper",
    },
    {
      id: "boxFloor",
      shape: floorOf(width, depth, board),
      color: "#b98d5b",
      surface: "paper",
    },
  ];
}

/** One side's round bar at half height and its two mounts to the wall. */
function declareBar(side: (typeof SIDES)[number]): IAutoMovieModelElement[] {
  const wall = { part: "box", align: { x: side.edge, y: "center" } } as const;
  const x: number = side.out * BAR_STAND;
  const along = (end: number): number => end * BAR_LENGTH / 2;
  return [
    {
      id: `${side.id}-handle`,
      shape: {
        type: "strut",
        radius: BAR_RADIUS,
        round: true,
        from: { ...wall, offset: { x, z: along(-1) } },
        to: { ...wall, offset: { x, z: along(1) } },
      },
      color: BAR,
    },
    ...ENDS.map((end): IAutoMovieModelElement => {
      const z: number = along(end);
      return {
        id: `${side.id}-handle-mount-${end}`,
        shape: {
          type: "strut",
          radius: MOUNT_RADIUS,
          from: { ...wall, offset: { z } },
          to: { ...wall, offset: { x, z } },
        },
        color: BAR,
      };
    }),
  ];
}

const LENGTH = {
  minimum: 0, maximum: null, required: true, unit: "m", open: "minimum",
  source: "Positive carton dimensions with room for the selected mounts.",
} as const;
