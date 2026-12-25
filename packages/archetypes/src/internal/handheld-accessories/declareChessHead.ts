import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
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
  fits?: IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, Dimension>[];
  connections: IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[];
  repeats?: IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, Dimension>[];
};

/**
 * What stands on a piece's stem, by which its kind is known.
 *
 * @param head What it is.
 * @param side The piece's side; a carved head looks toward the other one.
 * @param color Its flat colour.
 * @returns The part `head` with what it carries, standing on the part `body`.
 */
export function declareChessHead(
  head: Readonly<AutoMovieArchetypeChessPiece.Head>,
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
  if (head.type === "turned") {
    const { finial: top, points } = head;
    const onTop = top.type === "cut" ? "cross" : "ball";
    return {
      parts: [
        turned(head.profile),
        ...(points === undefined
          ? []
          : [
              {
                id: "point",
                shape: { type: "sphere", radius: scaled(points.radius, radius) },
                color,
              } as const,
            ]),
        top.type === "cut"
          ? extrudedPart<Dimension>(
              onTop,
              profile(top.outline, finial, finial),
              scaled(top.thickness, finial),
              color,
            )
          : {
              id: onTop,
              shape: { type: "sphere", radius: scaled(0.5, finial) },
              color,
            },
      ],
      // The points are balls half sunk in the head's top.
      fits:
        points === undefined
          ? undefined
          : [{ parts: ["head", "point"], depth: scaled(points.radius, radius) }],
      repeats:
        points === undefined
          ? undefined
          : [
              {
                parts: ["point"],
                at: { part: "head", align: { y: "max" } },
                course: { type: "circle" },
                count: points.count,
              },
            ],
      connections: [
        on("body", "head"),
        on("head", onTop),
        ...(points === undefined
          ? []
          : [
              {
                parent: { part: null, offset: { x: scaled(points.out, radius) } },
                child: { part: "point" },
              } as const,
            ]),
      ],
    };
  }
  if (head.type === "carved")
    return {
      parts: [
        extrudedPart<Dimension>(
          "head",
          profile(head.outline, quantity("head"), headHeight),
          quantity("headThickness"),
          color,
        ),
      ],
      connections: [on("body", "head", { y: side === "white" ? -90 : 90 })],
    };
  if (head.type === "tower")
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
            arc: { from: 0, to: head.merlons.arc },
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
          count: head.merlons.count,
        },
      ],
      connections: [on("body", "head")],
    };
  return {
    parts: [{ id: "head", shape: { type: "sphere", radius }, color }],
    connections: [on("body", "head")],
  };
}
