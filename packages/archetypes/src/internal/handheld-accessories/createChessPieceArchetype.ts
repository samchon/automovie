import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { roundPart } from "../device-parts/roundPart";
import { CHESS_PIECE_BASE } from "./CHESS_PIECE_BASE";
import { CHESS_PIECE_DIMENSIONS } from "./CHESS_PIECE_DIMENSIONS";
import { CHESS_PIECE_HEIGHTS } from "./CHESS_PIECE_HEIGHTS";
import { declareChessHead } from "./declareChessHead";

type Dimension = AutoMovieArchetypeChessPiece.Dimension;
type Kind = AutoMovieArchetypeChessPiece.Kind;

/** The contrasting finishes of the two sides. */
const COLORS: Readonly<Record<AutoMovieArchetypeChessPiece.Side, string>> = {
  white: "#efe4cf",
  black: "#2b2622",
};

/** Authored heights above the stem, as shares of the piece's height. */
const RISE: Readonly<Record<Kind, Partial<Record<Dimension, number>>>> = {
  king: { headHeight: 0.2, finial: 0.13 },
  queen: { headHeight: 0.2, finial: 0.07 },
  bishop: { headHeight: 0.25, finial: 0.06 },
  knight: { headHeight: 0.52 },
  rook: { headHeight: 0.28, merlon: 0.09 },
  pawn: {},
};

/** Authored sizes across the head, as shares of the base. */
const ACROSS: Readonly<Record<Kind, Partial<Record<Dimension, number>>>> = {
  king: { head: 0.66 },
  queen: { head: 0.7 },
  bishop: { head: 0.52 },
  knight: { head: 0.88, headThickness: 0.42 },
  rook: { head: 0.72, wall: 0.14 },
  pawn: { head: 0.56 },
};

/**
 * A wooden chess piece standing on its base: a foot, a stem under a collar, and
 * the head of its kind.
 */
export function createChessPieceArchetype(
  params: AutoMovieArchetypeChessPiece.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeChessPiece.Affordance, Dimension> {
  const { kind, side, location, mass } = params;
  const height = quantity<Dimension>("height");
  const base = quantity<Dimension>("base");
  const foot = quantity<Dimension>("foot");
  const stem = quantity<Dimension>("stem");
  const fixed = { height: CHESS_PIECE_HEIGHTS[kind], ...params.fixed, mass };
  const shares = (
    of: Partial<Record<Dimension, number>>,
    whole: typeof height,
  ) =>
    Object.fromEntries(
      Object.entries(of).map(([name, share]) => [name, scaled(share, whole)]),
    ) as Partial<Record<Dimension, ReturnType<typeof scaled<Dimension>>>>;
  const above: readonly Dimension[] =
    kind === "pawn"
      ? ["head"]
      : RISE[kind].finial === undefined
        ? ["headHeight"]
        : ["headHeight", "finial"];
  const body = above.reduce(
    (left, name) => difference<Dimension>(left, quantity(name)),
    difference<Dimension>(height, foot),
  );
  const draw = authoredKindDraw<Dimension, Kind>(
    "chessPiece",
    {
      height: "m",
      base: "m",
      foot: "m",
      stem: "m",
      collar: "m",
      head: "m",
      headHeight: "m",
      headThickness: "m",
      finial: "m",
      merlon: "m",
      wall: "m",
      mass: "kg",
    },
    CHESS_PIECE_DIMENSIONS,
    kind,
    fixed,
    undefined,
    // The first divides the height among foot, stem and head. The others put the
    // turned profile's widths in order.
    [
      {
        terms: {
          height: 1,
          foot: -1,
          ...Object.fromEntries(above.map((name) => [name, -1])),
        },
        minimum: 0,
        reason: "The stem rises between the foot and the head.",
      },
      {
        terms: { base: 1, collar: -1 },
        minimum: 0,
        reason: "The collar stays within the base.",
      },
      {
        terms: { base: 1, head: -1 },
        minimum: 0,
        reason: "The head stays within the base.",
      },
      {
        terms: { collar: 1, stem: -1 },
        minimum: 0,
        reason: "The collar stands out from the stem.",
      },
    ],
    undefined,
    openLaws<Dimension>(fixed, {
      base: scaled<Dimension>(CHESS_PIECE_BASE, height),
      foot: scaled<Dimension>(0.15, height),
      stem: scaled<Dimension>(0.45, base),
      collar: scaled<Dimension>(0.62, base),
      ...shares(RISE[kind], height),
      ...shares(ACROSS[kind], base),
    }),
  );
  const color = COLORS[side];
  const head = declareChessHead(kind, side, color);
  return {
    type: "model",
    id: params.id ?? "chessPiece",
    location,
    name: `${side} ${kind}`,
    draw: {
      ...draw,
      choices: {
        ...draw.choices,
        side: { value: side, options: { white: {}, black: {} } },
      },
    },
    parts: [
      roundPart<Dimension>("base", scaled(0.5, base), foot, color),
      {
        id: "body",
        shape: {
          type: "tube",
          segments: 24,
          stations: (
            [
              [0, scaled<Dimension>(0.42, base)],
              [0.5, scaled<Dimension>(0.5, stem)],
              [0.94, scaled<Dimension>(0.5, stem)],
              [0.97, scaled<Dimension>(0.5, quantity("collar"))],
              [1, scaled<Dimension>(0.5, quantity("collar"))],
            ] as const
          ).map(([up, outer]) => ({ y: scaled<Dimension>(up, body), outer })),
        },
        color,
      },
      ...head.parts,
    ],
    repeats: head.repeats,
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "body", align: { y: "min" } },
      },
      ...head.connections,
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "body",
          align: { y: { share: 0.75 } },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "precision",
        aperture: stem,
        length: scaled<Dimension>(0.38, body),
      },
      { id: "base", kind: "socket", at: { part: null } },
    ]),
    physics: { mass: quantity("mass"), material: "wood" },
  };
}
