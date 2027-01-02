import { ACCESSORY_WEARABLE_REFERENCE } from "./ACCESSORY_WEARABLE_REFERENCE";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
  IAutoMovieModelPoint,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { AutoMovieArchetypeAccessoryWearable } from "../../../../templates/props/AutoMovieArchetypeAccessoryWearable";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { MEASURE } from "../authored-measures/MEASURE";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { withDraw } from "../part-templates/withDraw";
import { dressPieces } from "../stage-prop-parts/dressPieces";
import { ACCESSORY_LIMITS } from "./ACCESSORY_LIMITS";
import { BELT_BUCKLE } from "./BELT_BUCKLE";
import { BELT_COLORS } from "./BELT_COLORS";
import { BELT_DRESS } from "./BELT_DRESS";
import { BELT_LOOP } from "./BELT_LOOP";
import { BELT_TONGUE } from "./BELT_TONGUE";
import { beltClosure } from "./beltClosure";
import { beltDraw } from "./beltDraw";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const CORNERS = [
  { x: 1, y: 1, from: 0 },
  { x: -1, y: 1, from: 90 },
  { x: -1, y: -1, from: 180 },
  { x: 1, y: -1, from: 270 },
] as const;

/** Tapered buckle prong profile at high detail. */
const PIN_DRAWING = turnedForm([
  [0.85, 0],
  [1, 0.08],
  [1, 0.86],
  [0.85, 0.96],
  [0.45, 1],
]);

/** A belt lying flat along `X` on `y = 0`, buckle toward `+X` and tongue toward `-X`. */
export function declareBeltPart(
  params: AutoMovieArchetypeAccessoryWearable.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeAccessoryWearable.REFERENCE = ACCESSORY_WEARABLE_REFERENCE;
  const { size, kg } = ownSizes(reference, params, [
    params.buckle,
    params.loop,
    params.tongue,
    params.waist,
  ]);
  const { bar, round } = { ...BELT_BUCKLE, ...params.buckle };
  const loop = { ...BELT_LOOP, ...params.loop };
  const tongue = { ...BELT_TONGUE, ...params.tongue };
  const colors = { ...BELT_COLORS, ...params.colors };
  const { waist } = params;
  const length: Measure = { dimension: "length" };
  const width: Measure = { dimension: "width" };
  const buckleWidth: Measure = { dimension: "buckleWidth" };
  const thickness: Measure = { dimension: "thickness" };
  const pinTravel: Measure = { dimension: "pinTravel" };

  const halfW: Measure = times(0.5, width);
  const west: Measure = times(-0.5, length);
  const frame: Measure = times(0.5, length);
  const buckleX: Measure = less(frame, times(0.5, buckleWidth));
  const east: Measure = plus(less(frame, buckleWidth), times(scaled<never>(0.5, bar), thickness));
  const keeperX: Measure = less(east, times(loop.behind, buckleWidth));
  const side: Measure = plus(halfW, thickness);
  const lyingY: Measure = times(1.5, thickness);
  const pinLen: Measure = less(buckleWidth, times(bar, thickness));
  const pinMidX: Measure = plus(east, times(0.5, pinLen));

  const across = (
    x: Measure,
    reach: Measure,
  ): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelPoint, string>[] => [
    { x, y: 0, z: times(-1, reach) },
    { x, y: 0, z: reach },
    { x, y: thickness, z: reach },
    { x, y: thickness, z: times(-1, reach) },
  ];

  const halfBuckle: Measure = times(0.5, buckleWidth);
  const outerR: Measure = times(sum<never>(round, bar), thickness);
  const innerR: Measure = times(round, thickness);
  const centre: Measure = less(halfBuckle, outerR);
  const ring = (
    radius: Measure,
  ): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelOutlinePoint, string>[] =>
    CORNERS.map(({ x, y, from }) => ({
      center: { x: times(x, centre), y: times(y, centre) },
      radii: { x: radius, y: radius },
      from,
      to: sum<never>(from, 90),
      segments: 4,
    }));

  const closure = waist !== undefined && params.sheet === undefined
    ? beltClosure<string>(east, west, { dimension: "breadth" }, { dimension: "depth" }, thickness)
    : undefined;
  const belt = declareObjectPart({
    ...(closure && {
      bends: [{ form: "free", part: "strap", bend: closure.bend }],
      rig: closure.rig,
    }),
    kg,
    pieces: dressPieces(
      {
        strap: {
          shape: {
            type: "loft",
            outer: [
              across(west, times(scaled<never>(0.5, tongue.tip), width)),
              across(plus(west, times(tongue.taper, width)), halfW),
              across(east, halfW),
            ],
          },
          matter: "leather",
          color: colors.leather,
          at: [east, times(0.5, thickness), 0],
          mount: [east, times(0.5, thickness), 0],
          sites: {
            tongueTip: {
              at: [west, times(0.5, thickness), 0],
              facing: { out: [-1, 0, 0], along: [0, 0, 1] },
              surface: { type: "span", length: times(tongue.tip, width), radius: times(0.5, thickness) },
              matter: "leather",
            },
          },
          ...(params.sheet !== undefined
            ? { yields: { type: "sheet", along: "x", ...params.sheet } }
            : {}),
        },
        buckle: {
          shape: {
            type: "extrusion",
            outer: ring(outerR),
            holes: [ring(innerR)],
            depth: thickness,
          },
          matter: "steel",
          color: colors.metal,
          at: [buckleX, times(0.5, thickness), 0],
          turn: tilted("x", 90),
        },
        pin: {
          ...rodPiece(times(0.5, thickness), pinLen, {
            matter: "steel",
            color: colors.metal,
            at: [pinMidX, lyingY, 0],
            turn: OBJECT_TURNS.Y_TO_POS_X,
            on: "pinHinge",
          }),
          drawing: PIN_DRAWING,
        },
        keeper: {
          shape: {
            type: "extrusion",
            outer: [
              { x: times(-1, side), y: 0 },
              { x: side, y: 0 },
              { x: side, y: times(loop.height, thickness) },
              { x: times(-1, side), y: times(loop.height, thickness) },
            ],
            holes: [
              [
                { x: times(-1, halfW), y: thickness },
                { x: halfW, y: thickness },
                { x: halfW, y: times(2, thickness) },
                { x: times(-1, halfW), y: times(2, thickness) },
              ],
            ],
            depth: times(loop.width, thickness),
          },
          matter: "leather",
          color: colors.leather,
          at: [keeperX, 0, 0],
          turn: tilted("y", 90),
          sites: {
            strapLoops: {
              at: [0, times(scaled<never>(0.5, loop.height), thickness), 0],
              facing: { out: [0, 0, -1], along: [-1, 0, 0] },
              surface: { type: "point" },
              matter: "leather",
            },
          },
        },
      },
      BELT_DRESS,
    ),
    moves: {
      pinHinge: {
        type: "hinge",
        at: [east, lyingY, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        range: [0, pinTravel],
      },
    },
    sites: {
      buckle: {
        at: [buckleX, times(0.5, thickness), 0],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X,
        surface: { type: "span", length: buckleWidth, radius: times(0.5, buckleWidth) },
        matter: "steel",
      },
      pin: {
        on: "pinHinge",
        at: [plus(east, pinLen), lyingY, 0],
        surface: { type: "span", length: thickness, radius: times(0.5, thickness) },
        matter: "steel",
      },
      wear:
        waist === undefined
          ? {
              at: [0, 0, 0],
              turn: OBJECT_TURNS.Y_TO_NEG_Y,
              surface: { type: "point" },
              matter: "leather",
            }
          : {
              at: [east, times(-0.5, { dimension: "depth" }), 0],
              facing: { out: [0, 0, 1], along: [-1, 0, 0] },
              surface: { type: "rectangle", width, depth: width },
              matter: "leather",
            },
    },
  });
  // The assembly owns its mass. The draw controls only the stock and fit.
  const { mass: _mass, ...limits } = ACCESSORY_LIMITS;
  return withDraw(belt, {
    draw: { ...beltDraw(waist, bar, loop, tongue, params.lap), limits },
    bindings: {
      width: size.width,
      thickness: size.thickness,
      buckleWidth: size.buckleWidth,
      pinTravel: size.pinTravel,
      ...(waist === undefined || params.length !== undefined ? { length: size.length } : {}),
      ...(typeof waist === "object" ? { breadth: waist.breadth, depth: waist.depth } : {}),
    },
  });
}
