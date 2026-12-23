import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { extrudedPart } from "../device-parts/extrudedPart";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeChessPiece.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Head = {
  parts: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[];
  repeats?: IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, Dimension>[];
};

/** A horse's head from the side, in head lengths ahead and head heights up. */
const HORSE: readonly (readonly [ahead: number, up: number])[] = [
  [-0.35, 0],
  [0.3, 0],
  [0.3, 0.15],
  [0.12, 0.42],
  [0.4, 0.4],
  [0.5, 0.5],
  [0.45, 0.62],
  [0.15, 0.85],
  [0.1, 1],
  [-0.05, 0.9],
  [-0.3, 0.7],
  [-0.5, 0.4],
];

/** The king's cross from the front, in its own heights. */
const CROSS: readonly (readonly [across: number, up: number])[] = [
  [-0.15, 0],
  [0.15, 0],
  [0.15, 0.45],
  [0.4, 0.45],
  [0.4, 0.75],
  [0.15, 0.75],
  [0.15, 1],
  [-0.15, 1],
  [-0.15, 0.75],
  [-0.4, 0.75],
  [-0.4, 0.45],
  [-0.15, 0.45],
];

/** Points round the queen's coronet and merlons round the rook's tower. */
const POINTS: number = 8;
const MERLONS: number = 6;

/**
 * What stands on a piece's stem, by which its kind is known: a cross on a
 * crown, a ball in a coronet, a mitre, a horse's head, a tower or a ball.
 *
 * @param kind The piece.
 * @param side Its side; a knight looks toward the other one.
 * @param color Its flat colour.
 * @returns The part `head` with what it carries, standing on the part `body`.
 */
export function declareChessHead(
  kind: AutoMovieArchetypeChessPiece.Kind,
  side: AutoMovieArchetypeChessPiece.Side,
  color: string,
): Head {
  const radius = scaled<Dimension>(0.5, quantity("head"));
  const headHeight = quantity<Dimension>("headHeight");
  const finial = quantity<Dimension>("finial");
  const on = (
    lower: string,
    part: string,
    turn?: { y: number },
  ): Head["connections"][number] => ({
    parent: { part: lower, align: { y: "max" }, turn },
    child: { part, align: { y: "min" } },
  });
  const turned = (
    stations: readonly (readonly [radius: number, up: number])[],
  ): Head["parts"][number] => ({
    id: "head",
    shape: {
      type: "tube",
      segments: 24,
      stations: stations.map(([out, up]) => ({
        y: scaled<Dimension>(up, headHeight),
        outer: scaled<Dimension>(out, radius),
      })),
    },
    color,
  });
  const profile = (
    points: readonly (readonly [number, number])[],
    across: Bind,
    up: Bind,
  ) =>
    points.map(([x, y]) => ({
      x: scaled<Dimension>(x, across),
      y: scaled<Dimension>(y, up),
    }));
  if (kind === "king")
    return {
      parts: [
        turned([[0.7, 0], [1, 0.8], [0.45, 1]]),
        extrudedPart<Dimension>(
          "cross",
          profile(CROSS, finial, finial),
          scaled(0.3, finial),
          color,
        ),
      ],
      connections: [on("body", "head"), on("head", "cross")],
    };
  if (kind === "queen")
    return {
      parts: [
        turned([[0.6, 0], [0.75, 0.6], [1, 1]]),
        {
          id: "point",
          shape: { type: "sphere", radius: scaled(0.12, radius) },
          color,
        },
        {
          id: "ball",
          shape: { type: "sphere", radius: scaled(0.5, finial) },
          color,
        },
      ],
      repeats: [
        {
          parts: ["point"],
          at: { part: "head", align: { y: "max" } },
          course: { type: "circle" },
          count: POINTS,
        },
      ],
      connections: [
        on("body", "head"),
        on("head", "ball"),
        {
          parent: { part: null, offset: { x: scaled(0.86, radius) } },
          child: { part: "point" },
        },
      ],
    };
  if (kind === "bishop")
    return {
      parts: [
        turned([[0.6, 0], [1, 0.35], [0.85, 0.65], [0.2, 1]]),
        {
          id: "ball",
          shape: { type: "sphere", radius: scaled(0.5, finial) },
          color,
        },
      ],
      connections: [on("body", "head"), on("head", "ball")],
    };
  if (kind === "knight")
    return {
      parts: [
        extrudedPart<Dimension>(
          "head",
          profile(HORSE, quantity("head"), headHeight),
          quantity("headThickness"),
          color,
        ),
      ],
      connections: [on("body", "head", { y: side === "white" ? -90 : 90 })],
    };
  if (kind === "rook")
    return {
      parts: [
        roundPart<Dimension>(
          "head",
          radius,
          difference(headHeight, quantity("merlon")),
          color,
        ),
        {
          id: "merlon",
          shape: {
            type: "tube",
            segments: 3,
            arc: { from: 0, to: 210 / MERLONS },
            stations: [0, quantity<Dimension>("merlon")].map((y) => ({
              y,
              outer: radius,
              inner: difference<Dimension>(radius, quantity("wall")),
            })),
          },
          color,
        },
      ],
      repeats: [
        {
          parts: ["merlon"],
          at: { part: "head", align: { y: "max" } },
          course: { type: "circle" },
          count: MERLONS,
        },
      ],
      connections: [on("body", "head")],
    };
  return {
    parts: [{ id: "head", shape: { type: "sphere", radius }, color }],
    connections: [on("body", "head")],
  };
}
