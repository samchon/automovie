import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBox } from "../../../../templates/props/AutoMovieArchetypeBox";
import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BOX_BUILD } from "../container-geometry/BOX_BUILD";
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

/** A folding carton with four top flaps, plain walls or two handles at its sides. */
export function declareBoxPart(
  params: AutoMovieArchetypeBox.IPartParams,
  reference: Readonly<Record<"width" | "height" | "depth" | "mass", number>>,
): IAutoMoviePartAssembly {
  const board: Measure = params.board ?? BOX_BUILD.board;
  const { size, kg } = ownSizes(reference, params, [
    params.board,
    params.minorReach,
    params.sideHandles,
    params.leftHandle,
    params.rightHandle,
  ]);
  const { width, height, depth } = size;
  const { minorReach } = params;
  if (minorReach === undefined) {
    const reach: Measure = MEASURE.least(
      MEASURE.times(0.5, depth),
      MEASURE.less(MEASURE.times(0.5, width), board),
    );
    return carton(params, kg, width, height, depth, board, reach);
  }
  const inner = carton(
    params,
    kg,
    { dimension: "width" },
    { dimension: "height" },
    { dimension: "depth" },
    { dimension: "board" },
    { dimension: "minorReach" },
  );
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(inner, {
        draw: {
          family: "box",
          units: { width: "m", height: "m", depth: "m", board: "m", minorReach: "m" },
          constraints: [
            {
              terms: { width: 1, minorReach: -2, board: -2 },
              minimum: 0,
              reason: "The inner flaps do not meet across the width.",
            },
          ],
          unseeded: "midpoint",
        },
        bindings: { width, height, depth, board, minorReach },
      }),
    },
    joins: {},
    ...forwarded("drawn", inner),
  });
}

function carton(
  params: AutoMovieArchetypeBox.IPartParams,
  kg: number | undefined,
  width: Measure,
  height: Measure,
  depth: Measure,
  board: Measure,
  minor: Measure,
): IAutoMoviePartAssembly {
  const matter: IObjectPart.Matter = "paper";
  // The side flaps lie on the walls, and the front and back ones on the side flaps.
  const lower: Measure = difference<string>(height, scaled<string>(2, board));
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
    const { radius, length, stand } = BOX_BUILD.bar;
    const bar =
      supplied === undefined && params.sideHandles === true
        ? barHandle(`${side}Handle`, { lay, at, radius, length, stand, matter: "plastic" })
        : undefined;
    return { side, lay, at, supplied, bar } as const;
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        ...openBoxPieces(box, { matter }),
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
        ...handles[0]!.bar?.pieces,
        ...handles[1]!.bar?.pieces,
      },
      [
        [/Bar$/, ROUND_DRESSES.contouredGrip],
        [/Post[AB]$/, ROUND_DRESSES.bar],
        [/./, JOINERY_DRESSES.board],
      ],
    ),
    moves: {
      frontFlap: flap([0, upper, z], OBJECT_TURNS.Y_TO_POS_X),
      backFlap: flap([0, upper, scaled<string>(-1, z)], OBJECT_TURNS.Y_TO_NEG_X),
      leftFlap: flap([x, lower, 0], OBJECT_TURNS.Y_TO_NEG_Z),
      rightFlap: flap([scaled<string>(-1, x), lower, 0], OBJECT_TURNS.Y_TO_POS_Z),
    },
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
      // On the shut flaps, as another object lies on a closed carton.
      top: {
        at: [0, height, 0],
        surface: { type: "rectangle", width, depth },
        matter,
      },
      seamLine: {
        at: [0, height, 0],
        surface: { type: "span", length: width },
        matter,
      },
      face: {
        at: [0, middle, z],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "rectangle", width, depth: height },
        matter,
      },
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
