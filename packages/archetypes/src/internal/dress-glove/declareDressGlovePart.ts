import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDressGlove } from "../../models/props/equipment/AutoMovieArchetypeDressGlove";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { product } from "../object-parts/product";
import { tilted } from "../object-parts/tilted";
import { DRESS_GLOVE_BUILD } from "./DRESS_GLOVE_BUILD";
import { DRESS_GLOVE_COLORS } from "./DRESS_GLOVE_COLORS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const FINGER: number = 1 / 8;

const MATTER = {
  leather: "leather",
  knit: "fabric",
  medical: "rubber",
} as const;

/** A hollow five-fingered glove standing on its open cuff, fingers along `+Y` and palm toward `+Z`. */
export function declareDressGlovePart(
  params: AutoMovieArchetypeDressGlove.IPartParams,
  reference: typeof AutoMovieArchetypeDressGlove.REFERENCE,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeDressGlove.Kind = params.kind ?? "leather";
  const side: "left" | "right" = params.side ?? "right";
  const { size, kg } = ownSizes(reference[kind], params, [params.build]);
  const { short, thumb } = { ...DRESS_GLOVE_BUILD, ...params.build };
  const color: string = params.color ?? DRESS_GLOVE_COLORS[kind];
  const matter = MATTER[kind];
  const { handLength, palmWidth, palmDepth, cuffLength, thickness } = size;

  const lateral: 1 | -1 = side === "left" ? -1 : 1;
  const finger: Measure = times(FINGER, palmWidth);
  const palmHalf: Measure = times(0.5, palmWidth);
  const depthHalf: Measure = times(0.5, palmDepth);
  const stall: Measure = less(finger, times(0.5, thickness));
  const bore: Measure = less(stall, thickness);
  const palmTop: Measure = plus(cuffLength, times(0.5, handLength));
  const webBottom: Measure = less(palmTop, thickness);
  const middle: Measure = times(0.5, handLength);
  const corner: Measure = times(0.5, finger);

  const outer = (y: Measure) => chamferedSection<string>("xz", y, palmHalf, depthHalf, corner);
  const inner = (y: Measure) =>
    chamferedSection<string>("xz", y, less(palmHalf, thickness), less(depthHalf, thickness), corner);

  const wallPiece = (from: Measure, to: Measure): IObjectPart.IPiece => ({
    shape: {
      type: "loft",
      closed: true,
      outer: [outer(from), outer(to)],
      inner: [inner(from), inner(to)],
    },
    matter,
    volume: product<string>(2, plus(palmWidth, palmDepth), thickness, less(to, from)),
    color,
  });

  const digits = [
    { digit: 2, across: 3, lessBy: short.index },
    { digit: 3, across: 1, lessBy: short.middle },
    { digit: 4, across: -1, lessBy: short.ring },
    { digit: 5, across: -3, lessBy: short.little },
  ].map(({ digit, across, lessBy }) => ({
    digit,
    x: times(across * lateral, finger),
    length: less(middle, times(lessBy, finger)),
  }));

  const pieces: Record<string, IObjectPart.IPiece> = {
    cuff: wallPiece(0, cuffLength),
    palm: wallPiece(cuffLength, webBottom),
    web: {
      shape: {
        type: "extrusion",
        outer: chamferedSection<string>("xy", 0, palmHalf, depthHalf, corner).map(({ x, y }) => ({
          x,
          y,
        })),
        holes: digits.map(({ x }) => [
          { center: { x, y: 0 }, radii: { x: bore, y: bore }, from: 0, to: 360 },
        ]),
        depth: thickness,
      },
      matter,
      volume: product<string>(palmWidth, palmDepth, thickness, 0.5),
      color,
      at: [0, less(palmTop, times(0.5, thickness)), 0],
      turn: tilted("x", 90),
    },
  };

  const thumbLen: Measure = times(thumb.length, handLength);
  const thumbTubeLen: Measure = less(thumbLen, stall);
  const thumbRad: number = (-lateral * thumb.angle * Math.PI) / 180;
  const thumbRootX: Measure = times(lateral, less(palmHalf, stall));
  const thumbRootY: Measure = plus(cuffLength, times(thumb.root, handLength));
  pieces["digit1"] = {
    shape: {
      type: "tube",
      stations: [
        { y: 0, outer: stall, inner: bore },
        { y: thumbTubeLen, outer: stall, inner: bore },
      ],
    },
    matter,
    volume: product<string>(2 * Math.PI, stall, thickness, thumbTubeLen),
    color,
    at: [thumbRootX, thumbRootY, 0],
    turn: tilted("z", -lateral * thumb.angle),
  };
  pieces["tip1"] = {
    shape: {
      type: "dome",
      radii: { x: stall, y: stall, z: stall },
      wall: thickness,
      latitude: { from: 0, to: 90 },
    },
    matter,
    volume: product<string>(2 * Math.PI, stall, stall, thickness),
    color,
    at: [
      plus(thumbRootX, times(-Math.sin(thumbRad), thumbTubeLen)),
      plus(thumbRootY, times(Math.cos(thumbRad), thumbTubeLen)),
      0,
    ],
    turn: tilted("z", -lateral * thumb.angle),
  };

  for (const { digit, x, length } of digits) {
    const tubeLen: Measure = less(length, stall);
    pieces[`digit${digit}`] = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: stall, inner: bore },
          { y: tubeLen, outer: stall, inner: bore },
        ],
      },
      matter,
      volume: product<string>(2 * Math.PI, stall, thickness, tubeLen),
      color,
      at: [x, palmTop, 0],
    };
    pieces[`tip${digit}`] = {
      shape: {
        type: "dome",
        radii: { x: stall, y: stall, z: stall },
        wall: thickness,
        latitude: { from: 0, to: 90 },
      },
      matter,
      volume: product<string>(2 * Math.PI, stall, stall, thickness),
      color,
      at: [x, plus(palmTop, tubeLen), 0],
    };
  }

  const indexDigit = digits[0]!;
  const middleDigit = digits[1]!;

  return declareObjectPart({
    kg,
    pieces,
    sites: {
      wear: {
        at: [0, cuffLength, 0],
        surface: { type: "point" },
        matter,
      },
      cuffMouth: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: less(depthHalf, thickness) },
        matter,
      },
      cuffPull: {
        at: [0, 0, depthHalf],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "span", length: palmHalf, radius: times(0.5, thickness) },
        matter,
      },
      indexTipPull: {
        at: [indexDigit.x, plus(palmTop, indexDigit.length), 0],
        surface: { type: "span", length: times(2, stall), radius: stall },
        matter,
      },
      middleTipPull: {
        at: [middleDigit.x, plus(palmTop, middleDigit.length), 0],
        surface: { type: "span", length: times(2, stall), radius: stall },
        matter,
      },
    },
  });
}
