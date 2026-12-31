import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { roundedPanel } from "../table-geometry/roundedPanel";
import { BOX_BUILD } from "./BOX_BUILD";
import { BOX_COLORS } from "./BOX_COLORS";
import { BOX_UNITS } from "./BOX_UNITS";
import { declareBoxFlaps } from "./declareBoxFlaps";

const SIDES = [
  { id: "left", edge: "max", out: 1 },
  { id: "right", edge: "min", out: -1 },
] as const;
const ENDS: readonly number[] = [-1, 1];

/**
 * A hollow cardboard carton, taped shut or under flaps, plain or with a round
 * handle on each side.
 */
export function createBoxArchetype(
  params: AutoMovieArchetypeBox.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBox.Affordance,
  AutoMovieArchetypeBox.Dimension
> {
  const { location, id, detail, sideHandles, flaps, load, rating, build, colors: chosen, ...fixed } =
    params;
  const made = { ...BOX_BUILD, ...build };
  const colors = { ...BOX_COLORS, ...chosen };
  const { bar } = made;
  const flapped = flaps === undefined
    ? undefined
    : declareBoxFlaps(colors.flaps);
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
  const floor = floorOf(width, depth, board);
  // What the carton holds fills one that is taped shut and lies on the floor of
  // one that opens.
  const held =
    flapped === undefined
      ? { ...floor, height: difference(height, scaled(2, board)) }
      : floor;
  const walls = flapped ? difference(height, scaled(2, board)) : height;
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeBox.Affordance, AutoMovieArchetypeBox.Dimension> = {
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
        board: flaps?.board ?? made.board,
        ...(flaps !== undefined ? { minorReach: flaps.minorReach } : {}),
      },
      constraints: [
        ...(bars
          ? [
              {
                terms: { height: 1 },
                minimum: scaled<never>(2, bar.mount),
                open: "minimum" as const,
                reason: "Each mount clears both edges of the side wall.",
              },
              {
                terms: { depth: 1 },
                minimum: sum<never>(bar.length, scaled<never>(2, bar.mount)),
                open: "minimum" as const,
                reason: "Both ends of the handle clear the front and back.",
              },
            ]
          : []),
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
            ]
          : []),
        {
          // A floor and the top, which is two flaps over each other or one board.
          terms: { height: 1, board: flapped === undefined ? -2 : -3 },
          minimum: 0,
          reason: "The walls stand taller than the boards over and under them.",
        },
        ...(["width", "depth"] as const).map((side) => ({
          terms: { [side]: 1, board: -2 },
          minimum: 0,
          reason: "The walls stand apart around the hollow.",
        })),
      ],
      limits: {
        board: { ...LENGTH, source: "Corrugated board thickness." },
        ...(flaps !== undefined
          ? {
              minorReach: {
                ...LENGTH,
                source: "Reach of the inner side flaps over the top.",
              },
            }
          : {}),
        width: LENGTH,
        height: LENGTH,
        depth: LENGTH,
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
      ...declareHollowCarton(flapped !== undefined, colors.board, walls)
        .map((part) => ({ roughness: 0.8, ...part })),
      ...(load === undefined
        ? []
        : [
            {
              id: "contents",
              shape: held,
              mass: { dimension: "load" as const },
              color: "#808080",
              roughness: 0.8,
              opacity: 0,
            },
          ]),
      ...(flapped?.parts ?? []).map((part) => ({ roughness: 0.8, ...part })),
      ...(bars ? SIDES.flatMap((side) => declareBar(side, bar, colors.bars)) : [])
        .map((part) => ({ roughness: 0.8, ...part })),
    ],
    connections: [
      { parent: { part: null }, child: { part: "box", align: { y: "min" } } },
      ...(load === undefined
        ? []
        : [
            {
              parent:
                flapped === undefined
                  ? { part: "boxFloor", align: { y: "max" as const } }
                  : { part: "boxFloor", align: { y: "min" as const } },
              child: { part: "contents", align: { y: "min" as const } },
            },
          ]),
      {
        parent: { part: null },
        child: { part: "boxFloor", align: { y: "min" } },
      },
      ...(flapped === undefined
        ? [
            {
              parent: { part: null, offset: { y: height } },
              child: { part: "boxTop", align: { y: "max" as const } },
            },
          ]
        : flapped.connections),
    ],
    ...(flapped === undefined ? {} : { joints: flapped.joints }),
    ...(bars
      ? {
          fits: SIDES.map((side) => ({
            parts: [
              `${side.id}-handle`,
              `${side.id}-handle-mount--1`,
              `${side.id}-handle-mount-1`,
            ],
            depth: larger(bar.radius, bar.mount),
          })),
        }
      : {}),
    sites: touching([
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
                id: `${side.id}Grip`,
                symmetry: "round",
                at: { part: `${side.id}-handle`, axes: "model", facing },
                aperture: scaled<never>(2, bar.radius),
                length: bar.length,
              }
            : {
                id: `${side.id}Grip`,
                symmetry: "none",
                at: {
                  part: "box",
                  align: { x: side.edge, y: "min" },
                  offset: { y: halfOf(height, 1) },
                  facing,
                },
                length: depth,
              };
        },
      ),
      {
        id: "top",
        at:
          flapped === undefined
            ? { part: "boxTop", align: { y: "max" } }
            : { part: null, offset: { y: height } },
        extent: [
          { x: halfOf(width, -1), y: 0, z: halfOf(depth, -1) },
          { x: halfOf(width, 1), y: 0, z: halfOf(depth, -1) },
          { x: halfOf(width, 1), y: 0, z: halfOf(depth, 1) },
          { x: halfOf(width, -1), y: 0, z: halfOf(depth, 1) },
        ],
      },
      {
        id: "face",
        at: {
          part: "box",
          align: { y: "min", z: "max" },
          offset: { y: halfOf(height, 1) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
    ]),
    rig: {
      symmetries: sidesAlike([
        ["leftGrip", "rightGrip"],
        ...(flapped === undefined
          ? []
          : ([
              ["leftFlap", "rightFlap"],
              ["leftFlapEdge", "rightFlapEdge"],
            ] as const)),
      ]),
    },
    physics: {
      mass: gross,
      material: "paper",
    },
  };
  if (detail !== "high") return model;
  type Dimension = AutoMovieArchetypeBox.Dimension;
  // The four wall cells meet along the mitres of the original loft.
  const outline = (sx: number, sz: number, dx: number, dz: number) => ({
    point: [
      scaled(sx, difference(scaled(0.5, width), scaled(dx, board))),
      scaled(sz, difference(scaled(0.5, depth), scaled(dz, board))),
    ],
    corner: true,
  } as const);
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  const folds = corners.map(([x, z], feature) => {
    const [u, v] = corners[(feature + 1) % corners.length]!;
    // Each panel owns half of each fold, meeting its neighbour at the diagonal.
    const normal = sum<never>(270, scaled<never>(90, feature));
    const corner = (sx: number, sz: number, from: IAutoMovieModelDeclaration.IExpression<never>, to: IAutoMovieModelDeclaration.IExpression<never>) => {
      const [cx, cz] = outline(sx, sz, 1, 1).point;
      return {
        center: { x: cx, y: cz },
        radii: { x: board, y: board },
        from,
        to,
        start: { corner: true },
        end: { corner: true },
      };
    };
    const ring = [
      corner(x, z, difference<never>(normal, 45), normal),
      corner(u, v, normal, sum<never>(normal, 45)),
      outline(u, v, 1, 1),
      outline(x, z, 1, 1),
    ];
    return {
      part: { path: ["box"] as const, feature },
      form: AutoMovieArchetypeSketch.loft<Dimension>([
        AutoMovieArchetypeSketch.section(0, ring),
        AutoMovieArchetypeSketch.section(walls, ring),
      ]),
    };
  });
  const major = roundedPanel<Dimension>(width, board, scaled(0.5, depth), 0.4);
  const minor = roundedPanel<Dimension>(
    quantity("minorReach"),
    board,
    depth,
    0.4,
  );
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [
      ...folds,
      ...(flapped ? [
        { part: "frontFlap", form: major }, { part: "backFlap", form: major },
        { part: "leftFlap", form: minor }, { part: "rightFlap", form: minor },
      ] : []),
    ],
  });
}

/** The board that closes a carton's bottom or top inside its walls. */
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
  return scaled(scaled<never>(sign, 0.5), dimension);
}

/**
 * The carton's four walls in one loft and a floor inside them. Under flaps the
 * walls end short of them. Taped shut, a top lies between the walls.
 */
function declareHollowCarton(
  flapped: boolean,
  color: string,
  walls: IAutoMovieModelDeclaration.IExpression<AutoMovieArchetypeBox.Dimension>,
): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelElement,
  AutoMovieArchetypeBox.Dimension
>[] {
  const board = quantity<AutoMovieArchetypeBox.Dimension>("board");
  const width = quantity<AutoMovieArchetypeBox.Dimension>("width");
  const depth = quantity<AutoMovieArchetypeBox.Dimension>("depth");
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
      color,
      surface: "paper",
    },
    ...["boxFloor", ...(flapped ? [] : ["boxTop"])].map((id) => ({
      id,
      shape: floorOf(width, depth, board),
      color,
      surface: "paper",
    })),
  ];
}

/** One side's round bar at half height and its two mounts to the wall. */
function declareBar(
  side: (typeof SIDES)[number],
  bar: AutoMovieArchetypeBox.IBar,
  color: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBox.Dimension>[] {
  const wall = { part: "box", align: { x: side.edge, y: "center" } } as const;
  const x = scaled<never>(side.out, bar.stand);
  const along = (end: number) => scaled<never>(end, scaled<never>(0.5, bar.length));
  return [
    {
      id: `${side.id}-handle`,
      shape: {
        type: "strut",
        radius: bar.radius,
        round: true,
        from: { ...wall, offset: { x, z: along(-1) } },
        to: { ...wall, offset: { x, z: along(1) } },
      },
      color,
    },
    ...ENDS.map((end): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBox.Dimension> => {
      const z = along(end);
      return {
        id: `${side.id}-handle-mount-${end}`,
        shape: {
          type: "strut",
          radius: bar.mount,
          from: { ...wall, offset: { z } },
          to: { ...wall, offset: { x, z } },
        },
        color,
      };
    }),
  ];
}

const LENGTH = {
  minimum: 0,
  maximum: null,
  required: true,
  unit: "m",
  open: "minimum",
  source: "Positive carton dimensions with room for the selected mounts.",
} as const;
