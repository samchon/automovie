import { BOX_REFERENCE } from "./BOX_REFERENCE";
import type { AutoMovieModelUnit, IAutoMovieModelConstraint, IAutoMovieModelLimit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBox } from "../../../../templates/props/AutoMovieArchetypeBox";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BOX_BUILD } from "../container-geometry/BOX_BUILD";
import { BOX_COLORS } from "../container-geometry/BOX_COLORS";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { barHandle } from "../object-parts/barHandle";
import { boxPiece } from "../object-parts/boxPiece";
import { boxSites } from "../object-parts/boxSites";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { openBoxPieces } from "../object-parts/openBoxPieces";
import { ownSizes } from "../object-parts/ownSizes";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type Dim = "width" | "height" | "depth" | "board" | "minorReach" | "load" | "rating";

/** A folding or taped-shut carton, plain walls or two handles at its sides. */
export function declareBoxPart(
  params: AutoMovieArchetypeBox.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<"width" | "height" | "depth" | "mass", number>> = BOX_REFERENCE;
  const build: AutoMovieArchetypeBox.IBuild = {
    board: params.build?.board ?? BOX_BUILD.board,
    bar: { ...BOX_BUILD.bar, ...params.build?.bar },
  };
  const colors: Readonly<Record<AutoMovieArchetypeBox.Colored, string>> = {
    ...BOX_COLORS,
    ...params.colors,
  };
  const flapped: boolean = params.flaps !== false;
  const board: Measure =
    (typeof params.flaps === "object" ? params.flaps.board : undefined) ??
    params.board ??
    build.board;
  const minorReach: Measure | undefined = flapped
    ? (typeof params.flaps === "object" ? params.flaps.minorReach : undefined) ??
      params.minorReach
    : undefined;
  const { size, kg } = ownSizes(reference, params, [
    params.board,
    params.minorReach,
    params.flaps,
    params.build,
    params.sideHandles,
    params.leftHandle,
    params.rightHandle,
    params.load,
    params.rating,
  ]);
  const { width, height, depth } = size;
  const usesBars: boolean =
    params.sideHandles === true &&
    (params.leftHandle === undefined || params.rightHandle === undefined);
  const needsDraw: boolean =
    minorReach !== undefined ||
    params.load !== undefined ||
    params.rating !== undefined ||
    params.flaps !== undefined ||
    params.build !== undefined ||
    params.sideHandles === true ||
    params.board !== undefined;
  const hasContents: boolean = params.load !== undefined && params.load > 0;
  if (!needsDraw) {
    const reach: Measure = MEASURE.least(
      MEASURE.times(0.5, depth),
      MEASURE.less(MEASURE.times(0.5, width), board),
    );
    return carton(params, kg, build, colors, flapped, width, height, depth, board, reach, false, undefined);
  }
  const units: Partial<Record<Dim, AutoMovieModelUnit>> = {
    width: "m",
    height: "m",
    depth: "m",
    board: "m",
    ...(minorReach !== undefined ? { minorReach: "m" as const } : {}),
    ...(params.load !== undefined ? { load: "kg" as const } : {}),
    ...(params.rating !== undefined ? { rating: "kg" as const } : {}),
  };
  const limits: Partial<Record<Dim, IAutoMovieModelLimit<Dim>>> = {
    board: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Corrugated board thickness." },
    ...(minorReach !== undefined
      ? { minorReach: { minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Reach of the inner side flaps over the top." } }
      : {}),
    ...(params.load !== undefined
      ? { load: { minimum: 0, maximum: null, unit: "kg", source: "A carton holds nothing or something." } }
      : {}),
    ...(params.rating !== undefined
      ? { rating: { minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "A carton's rating admits some contents." } }
      : {}),
  };
  const constraints: IAutoMovieModelConstraint<Dim>[] = [
    ...(minorReach !== undefined
      ? [
          {
            terms: { width: 1, minorReach: -2, board: -2 },
            minimum: 0,
            reason: "The inner flaps do not meet across the width.",
          },
        ]
      : []),
    {
      terms: { height: 1, board: flapped ? -3 : -2 },
      minimum: 0,
      reason: "The walls stand taller than the boards over and under them.",
    },
    {
      terms: { width: 1, board: -2 },
      minimum: 0,
      reason: "The walls stand apart around the hollow.",
    },
    {
      terms: { depth: 1, board: -2 },
      minimum: 0,
      reason: "The walls stand apart around the hollow.",
    },
    ...(params.rating !== undefined && params.load !== undefined
      ? [
          {
            terms: { rating: 1, load: -1 },
            minimum: 0,
            reason: "The contents stay within the carton's rating.",
          },
        ]
      : []),
    ...(usesBars
      ? [
          {
            terms: { height: 1 },
            minimum: scaled<never>(2, build.bar.mount),
            open: "minimum" as const,
            reason: "Each mount clears both edges of the side wall.",
          },
          {
            terms: { depth: 1 },
            minimum: sum<never>(build.bar.length, scaled<never>(2, build.bar.mount)),
            open: "minimum" as const,
            reason: "Both ends of the handle clear the front and back.",
          },
        ]
      : []),
  ];
  const minorBinding: Measure =
    minorReach ??
    MEASURE.least(
      MEASURE.times(0.5, { dimension: "depth" }),
      MEASURE.less(MEASURE.times(0.5, { dimension: "width" }), { dimension: "board" }),
    );
  const inner = carton(
    params,
    kg,
    build,
    colors,
    flapped,
    { dimension: "width" },
    { dimension: "height" },
    { dimension: "depth" },
    { dimension: "board" },
    minorBinding,
    hasContents,
    params.load !== undefined ? { dimension: "load" } : undefined,
  );
  const bindings: Partial<Record<Dim, Measure>> = {
    width,
    height,
    depth,
    board,
    ...(minorReach !== undefined ? { minorReach } : {}),
    ...(params.load !== undefined ? { load: params.load } : {}),
    ...(params.rating !== undefined ? { rating: params.rating } : {}),
  };
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(inner, {
        draw: {
          family: "box",
          units,
          limits,
          constraints,
          unseeded: "midpoint",
        },
        bindings,
      }),
    },
    joins: {},
    ...forwarded("drawn", inner),
  });
}

function carton(
  params: AutoMovieArchetypeBox.IPartParams,
  kg: number | undefined,
  build: AutoMovieArchetypeBox.IBuild,
  colors: Readonly<Record<AutoMovieArchetypeBox.Colored, string>>,
  flapped: boolean,
  width: Measure,
  height: Measure,
  depth: Measure,
  board: Measure,
  minor: Measure,
  hasContents: boolean,
  load: Measure | undefined,
): IAutoMoviePartAssembly {
  const matter: IObjectPart.Matter = "paper";
  // The side flaps lie on the walls, and the front and back ones on the side flaps.
  const lower: Measure = flapped ? difference<string>(height, scaled<string>(2, board)) : height;
  const upper: Measure = difference<string>(height, board);
  const box = { width, height: lower, depth, wall: board };
  const x: Measure = scaled<string>(0.5, width);
  const z: Measure = scaled<string>(0.5, depth);
  const major: Measure = z;
  const middle: Measure = scaled<string>(0.5, height);
  const crown: Measure = sum<string>(upper, scaled<string>(0.5, board));
  const under: Measure = sum<string>(lower, scaled<string>(0.5, board));
  const handles = (["left", "right"] as const).map((side) => {
    const sign: 1 | -1 = side === "left" ? 1 : -1;
    const lay = side === "left" ? "z+x" : "z-x";
    const at: IObjectPart.Point = [scaled<string>(sign, x), middle, 0];
    const supplied = params[`${side}Handle`];
    const { radius, length, stand } = build.bar;
    const bar =
      supplied === undefined && params.sideHandles === true
        ? barHandle(`${side}Handle`, { lay, at, radius, length, stand, matter: "plastic" })
        : undefined;
    return { side, lay, at, supplied, bar } as const;
  });
  const boards = (pieces: Record<string, IObjectPart.IPiece>, color: string): Record<string, IObjectPart.IPiece> =>
    Object.fromEntries(Object.entries(pieces).map(([name, piece]) => [
      name, { ...piece, color, drawing: piece.drawing ?? JOINERY_DRESSES.board },
    ]));
  const barPieces = (bar: ReturnType<typeof barHandle> | undefined): Record<string, IObjectPart.IPiece> =>
    bar === undefined ? {} : Object.fromEntries(Object.entries(bar.pieces).map(([name, piece]) => [
      name, { ...piece, color: colors.bars },
    ]));
  const flapPieces: Record<string, IObjectPart.IPiece> = flapped
    ? boards(
        {
          frontFlapBoard: boxPiece([width, board, major], {
            matter,
            on: "frontFlap",
            at: [0, crown, scaled<string>(0.5, z)],
          }),
          backFlapBoard: boxPiece([width, board, major], {
            matter,
            on: "backFlap",
            at: [0, crown, scaled<string>(-0.5, z)],
          }),
          leftFlapBoard: boxPiece([minor, board, depth], {
            matter,
            on: "leftFlap",
            at: [difference<string>(x, scaled<string>(0.5, minor)), under, 0],
          }),
          rightFlapBoard: boxPiece([minor, board, depth], {
            matter,
            on: "rightFlap",
            at: [difference<string>(scaled<string>(0.5, minor), x), under, 0],
          }),
        },
        colors.flaps,
      )
    : {
        topBoard: {
          ...boxPiece(
            [difference<string>(width, scaled<string>(2, board)), board, difference<string>(depth, scaled<string>(2, board))],
            {
              matter,
              at: [0, sum<string>(upper, scaled<string>(0.5, board)), 0],
            },
          ),
          color: colors.board,
          drawing: JOINERY_DRESSES.board,
        },
      };
  const contentsPieces: Record<string, IObjectPart.IPiece> =
    hasContents && load !== undefined
      ? {
          contents: {
            ...boxPiece(
              [
                difference<string>(width, scaled<string>(2, board)),
                flapped ? board : difference<string>(height, scaled<string>(2, board)),
                difference<string>(depth, scaled<string>(2, board)),
              ],
              {
                matter,
                opacity: 0,
                kg: load,
                at: [
                  0,
                  flapped
                    ? scaled<string>(0.5, board)
                    : sum<string>(board, scaled<string>(0.5, difference<string>(height, scaled<string>(2, board)))),
                  0,
                ],
              },
            ),
            color: "#808080",
          },
        }
      : {};
  const totalKg: Measure | undefined =
    kg === undefined
      ? undefined
      : hasContents && load !== undefined
        ? sum<string>(kg, load)
        : kg;
  return declareObjectPart({
    kg: totalKg,
    pieces: {
      ...boards(openBoxPieces(box, { matter }), colors.board),
      ...flapPieces,
      ...((handles[0]!.bar || handles[1]!.bar) && dressPieces(
        { ...barPieces(handles[0]!.bar), ...barPieces(handles[1]!.bar) },
        [
          [/Bar$/, ROUND_DRESSES.contouredGrip],
          [/Post[AB]$/, ROUND_DRESSES.bar],
          [/./, JOINERY_DRESSES.board],
        ],
      )),
      ...contentsPieces,
    },
    moves: flapped
      ? {
          frontFlap: flap([0, upper, z], OBJECT_TURNS.Y_TO_POS_X),
          backFlap: flap([0, upper, scaled<string>(-1, z)], OBJECT_TURNS.Y_TO_NEG_X),
          leftFlap: flap([x, lower, 0], OBJECT_TURNS.Y_TO_NEG_Z),
          rightFlap: flap([scaled<string>(-1, x), lower, 0], OBJECT_TURNS.Y_TO_POS_Z),
        }
      : {},
    components: Object.fromEntries(
      handles.flatMap(({ side, lay, at, supplied }) =>
        supplied === undefined
          ? []
          : [
              [
                `${side}Handle`,
                {
                  part: supplied,
                  at,
                  turn: BAR_LAYS[lay].site,
                  sites: { [`${side}Grip`]: "grip" },
                },
              ],
            ],
      ),
    ),
    sites: {
      ...boxSites(box, matter),
      // On the shut flaps or fixed top board, as another object lies on a closed carton.
      top: {
        at: [0, height, 0],
        surface: { type: "rectangle", width, depth },
        matter,
      },
      ...(flapped
        ? {
            seamLine: {
              at: [0, height, 0],
              surface: { type: "span", length: width },
              matter,
            },
          }
        : {}),
      face: {
        at: [0, middle, z],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width, depth: height },
        matter,
      },
      ...(flapped
        ? {
            frontFlapEdge: {
              on: "frontFlap",
              at: [0, crown, 0],
              turn: OBJECT_TURNS.Y_TO_NEG_Z,
              surface: { type: "rectangle", width, depth: board },
              matter,
            },
            backFlapEdge: {
              on: "backFlap",
              at: [0, crown, 0],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
              surface: { type: "rectangle", width, depth: board },
              matter,
            },
            leftFlapEdge: {
              on: "leftFlap",
              at: [difference<string>(x, minor), under, 0],
              turn: OBJECT_TURNS.Y_TO_NEG_X,
              surface: { type: "rectangle", width: depth, depth: board },
              matter,
            },
            rightFlapEdge: {
              on: "rightFlap",
              at: [difference<string>(minor, x), under, 0],
              turn: OBJECT_TURNS.Y_TO_POS_X,
              surface: { type: "rectangle", width: depth, depth: board },
              matter,
            },
          }
        : {}),
      ...Object.fromEntries(
        handles.flatMap(({ side, lay, at, supplied, bar }): [string, IObjectPart.ISite][] =>
          supplied !== undefined
            ? []
            : [
                [
                  `${side}Grip`,
                  bar?.site ?? {
                    at,
                    turn: BAR_LAYS[lay].site,
                    surface: { type: "rectangle", width: depth, depth: height },
                    matter,
                  },
                ],
              ],
        ),
      ),
    },
  });
}

/** A flap that lies shut at 0 and folds out over its wall. */
function flap(at: IObjectPart.Point, turn: IObjectPart.Turn): IObjectPart.IMove {
  return { type: "hinge", at, turn, range: [0, 180] };
}
