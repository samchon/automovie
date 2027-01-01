import { DRESS_GLOVE_REFERENCE } from "./DRESS_GLOVE_REFERENCE";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeDressGlove } from "../../../../templates/props/AutoMovieArchetypeDressGlove";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { MEASURE } from "../authored-measures/MEASURE";
import { chamferedSection } from "../authored-measures/chamferedSection";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { tilted } from "../object-parts/tilted";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { DRESS_GLOVE_BUILD } from "./DRESS_GLOVE_BUILD";
import { DRESS_GLOVE_COLORS } from "./DRESS_GLOVE_COLORS";
import { DRESS_GLOVE_UNITS } from "./DRESS_GLOVE_UNITS";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

const MATTER = {
  leather: "leather",
  knit: "fabric",
  medical: "rubber",
} as const;

/** A hollow five-fingered glove standing on its open cuff, fingers along `+Y` and palm toward `+Z`. */
export function declareDressGlovePart(
  params: AutoMovieArchetypeDressGlove.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeDressGlove.REFERENCE = DRESS_GLOVE_REFERENCE;
  const kind: AutoMovieArchetypeDressGlove.Kind = params.kind ?? "leather";
  const side: "left" | "right" = params.side ?? "right";
  const { size, kg } = ownSizes(reference[kind], params, [params.build]);
  const { short, thumb } = { ...DRESS_GLOVE_BUILD, ...params.build };
  const color: string = params.color ?? DRESS_GLOVE_COLORS[kind];
  const matter = MATTER[kind];
  const { handLength, palmWidth, palmDepth, cuffLength, thickness } = size;

  const lateral: 1 | -1 = side === "left" ? -1 : 1;
  const finger: Measure = times(quotient<never>(1, 8), palmWidth);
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

  const cloth = params.sheet === undefined
    ? {}
    : { yields: { type: "sheet" as const, along: "y" as const, ...params.sheet } };
  const wallPiece = (from: Measure, to: Measure): IObjectPart.IPiece => ({
    shape: {
      type: "loft",
      closed: true,
      outer: [outer(from), outer(to)],
      inner: [inner(from), inner(to)],
    },
    matter,
    color,
  });

  const digits = [
    { digit: 2, across: 3, lessBy: short.index },
    { digit: 3, across: 1, lessBy: short.middle },
    { digit: 4, across: -1, lessBy: short.ring },
    { digit: 5, across: -3, lessBy: short.little },
  ].map(({ digit, across, lessBy }) => ({
    digit,
    x: times(scaled<never>(across, lateral), finger),
    length: less(middle, times(lessBy, finger)),
  }));

  const pieces: Record<string, IObjectPart.IPiece> = {
    cuff: wallPiece(0, cuffLength),
    palm: {
      ...wallPiece(cuffLength, webBottom),
      ...cloth,
      at: [0, cuffLength, 0],
      mount: [0, cuffLength, 0],
    },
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
      color,
      at: [0, less(palmTop, times(0.5, thickness)), 0],
      turn: tilted("x", 90),
    },
  };

  const thumbLen: Measure = times(thumb.length, handLength);
  const thumbTubeLen: Measure = less(thumbLen, stall);
  const thumbRootX: Measure = times(lateral, less(palmHalf, stall));
  const thumbRootY: Measure = plus(cuffLength, times(thumb.root, handLength));
  pieces["digit1"] = {
    ...cloth,
    shape: {
      type: "tube",
      stations: [
        { y: 0, outer: stall, inner: bore },
        { y: thumbTubeLen, outer: stall, inner: bore },
      ],
    },
    matter,
    color,
    at: [thumbRootX, thumbRootY, 0],
    turn: tilted("z", times(times(-1, lateral), thumb.angle)),
    ports: { tip: placedPort({ at: [0, thumbTubeLen, 0] }) },
  };
  pieces["tip1"] = {
    shape: {
      type: "dome",
      radii: { x: stall, y: stall, z: stall },
      wall: thickness,
      latitude: { from: 0, to: 90 },
    },
    matter,
    color,
    from: AutoMovieArchetypePart.ref("digit1", "tip"),
  };

  for (const { digit, x, length } of digits) {
    const tubeLen: Measure = less(length, stall);
    pieces[`digit${digit}`] = {
      ...cloth,
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: stall, inner: bore },
          { y: tubeLen, outer: stall, inner: bore },
        ],
      },
      matter,
      color,
      at: [x, palmTop, 0],
      ports: { tip: placedPort({ at: [0, tubeLen, 0] }) },
    };
    pieces[`tip${digit}`] = {
      shape: {
        type: "dome",
        radii: { x: stall, y: stall, z: stall },
        wall: thickness,
        latitude: { from: 0, to: 90 },
      },
      matter,
      color,
      from: AutoMovieArchetypePart.ref(`digit${digit}`, "tip"),
      ...(digit === 2 || digit === 3 ? {
        sites: {
          [digit === 2 ? "indexTipPull" : "middleTipPull"]: {
            at: [0, stall, 0],
            surface: { type: "span", length: times(2, stall), radius: stall },
            matter,
          },
        },
      } : {}),
    };
  }

  const glove = declareObjectPart({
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
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(glove, {
        draw: {
          family: "dressGlove",
          units: DRESS_GLOVE_UNITS,
          limits: {
            mass: { minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "A weighed glove." },
          },
          constraints: [
            {
              terms: { palmDepth: 1, palmWidth: -0.25, thickness: 1 },
              minimum: 0,
              reason: "The finger stalls stand within the palm's depth.",
            },
            {
              terms: { palmWidth: 0.125, thickness: -1.5 },
              minimum: 0,
              open: "minimum",
              reason: "A finger stall is wider than its wall.",
            },
            {
              terms: { handLength: 0.5, palmWidth: -0.125 * (short.little + 1), thickness: 0.5 },
              minimum: 0,
              open: "minimum",
              reason: "The little finger is longer than its round end.",
            },
          ],
          unseeded: "midpoint",
        },
        bindings: {
          handLength,
          palmWidth,
          palmDepth,
          cuffLength,
          thickness,
          ...(kg !== undefined ? { mass: kg } : {}),
        },
      }),
    },
    joins: {},
    ...forwarded("drawn", glove),
  });
}
