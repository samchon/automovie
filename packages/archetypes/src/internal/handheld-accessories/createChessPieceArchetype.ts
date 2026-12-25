import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { roundPart } from "../device-parts/roundPart";
import { CHESS_PIECE_BUILD } from "./CHESS_PIECE_BUILD";
import { CHESS_PIECE_COLORS } from "./CHESS_PIECE_COLORS";
import { CHESS_PIECE_HEADS } from "./CHESS_PIECE_HEADS";
import { CHESS_PIECE_HEIGHTS } from "./CHESS_PIECE_HEIGHTS";
import { CHESS_PIECE_KINDS } from "./CHESS_PIECE_KINDS";
import { declareChessHead } from "./declareChessHead";

type Dimension = AutoMovieArchetypeChessPiece.Dimension;
type Kind = AutoMovieArchetypeChessPiece.Kind;

/** What every piece has: its size, its foot and its stem. */
const COMMON = ["height", "base", "foot", "stem", "collar", "mass"] as const;

/**
 * Sizes every piece takes where its author states none: the base, within FIDE's
 * 40 to 50 percent of the height, and estimated shares of the height for the
 * foot and of the base for the stem and the collar.
 */
const SHARES = { base: 0.45, foot: 0.15, stem: 0.45, collar: 0.62 } as const;

/** The dimensions a piece with a head has. */
const dimensionsOf = (
  head: Readonly<AutoMovieArchetypeChessPiece.Head>,
): readonly Dimension[] => [
  ...COMMON,
  ...(Object.keys(head.across) as Dimension[]),
  ...(Object.keys(head.rise) as Dimension[]),
];

/**
 * A wooden chess piece standing on its base: a foot, a stem under a collar, and
 * the head of its kind.
 */
export function createChessPieceArchetype(
  params: AutoMovieArchetypeChessPiece.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeChessPiece.Affordance, Dimension> {
  const { kind, side, location, mass, head: crown = CHESS_PIECE_HEADS[kind] } =
    params;
  const build = { ...CHESS_PIECE_BUILD, ...params.build };
  const kinds = Object.fromEntries(
    CHESS_PIECE_KINDS.map((name) => [
      name,
      dimensionsOf(name === kind ? crown : CHESS_PIECE_HEADS[name]),
    ]),
  ) as Record<Kind, readonly Dimension[]>;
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
  // A head no height is stated for is a ball, as high as it is across.
  const risen = (["headHeight", "finial"] as const).filter((name) =>
    kinds[kind].includes(name),
  );
  const above: readonly Dimension[] = risen.length === 0 ? ["head"] : risen;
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
    kinds,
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
    {
      base: scaled<Dimension>(SHARES.base, height),
      foot: scaled<Dimension>(SHARES.foot, height),
      stem: scaled<Dimension>(SHARES.stem, base),
      collar: scaled<Dimension>(SHARES.collar, base),
      ...shares(crown.rise, height),
      ...shares(crown.across, base),
    },
  );
  const color = { ...CHESS_PIECE_COLORS, ...params.colors }[side];
  const head = declareChessHead(crown, side, color);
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
          stations: (
            [
              [0, scaled<Dimension>(0.5 * build.flare, base)],
              [build.waist, scaled<Dimension>(0.5, stem)],
              [build.neck, scaled<Dimension>(0.5, stem)],
              [build.ring, scaled<Dimension>(0.5, quantity("collar"))],
              [1, scaled<Dimension>(0.5, quantity("collar"))],
            ] as const
          ).map(([up, outer]) => ({ y: scaled<Dimension>(up, body), outer })),
        },
        color,
      },
      ...head.parts,
    ],
    repeats: head.repeats,
    fits: head.fits,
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
        symmetry: "round",
        at: {
          part: "body",
          align: { y: { share: build.grip } },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: stem,
        length: scaled<Dimension>(build.hold, body),
      },
      { id: "rest", at: { part: null } },
    ]),
    physics: { mass: quantity("mass"), material: "wood" },
  };
}
