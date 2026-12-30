import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { HIGH_CHAIR_COLORS } from "./HIGH_CHAIR_COLORS";

type Dimension = AutoMovieArchetypeHighChair.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;

const LEGS = [
  ["leg-1", 1, "max", 1, "max"],
  ["leg-2", -1, "min", 1, "max"],
  ["leg-3", 1, "max", -1, "min"],
  ["leg-4", -1, "min", -1, "min"],
] as const;

/** Each side of the shell, the seat's edge it stands at and its own. */
const SIDES = [
  ["side-left", "max", "min"],
  ["side-right", "min", "max"],
] as const;

/**
 * A seat between two sides and a back, on legs that splay from its corners to
 * the footprint, with a tray over the sides where the author asks for one.
 */
export function declareHighChair(
  params: AutoMovieArchetypeHighChair.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeHighChair.Affordance, Dimension> {
  const colors = { ...HIGH_CHAIR_COLORS, ...params.colors };
  const seatHeight = quantity<Dimension>("seatHeight");
  const seatWidth = quantity<Dimension>("seatWidth");
  const seatDepth = quantity<Dimension>("seatDepth");
  const shell = quantity<Dimension>("shell");
  const radius: Value = scaled(0.5, quantity<Dimension>("leg"));
  const foot = (side: number, across: "width" | "depth"): Value =>
    scaled(side, difference(scaled(0.5, quantity<Dimension>(across)), radius));
  const board = (
    id: string,
    width: Value,
    height: Value,
    depth: Value,
    color: string = colors.shell,
  ): Node<IAutoMovieModelElement> => ({
    id,
    shape: { type: "box", width, height, depth },
    color,
  });
  const tray: boolean = params.tray === true;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "highChair",
    name: "high chair",
    draw,
    parts: [
      ...LEGS.map(
        ([id, sx, x, sz, z]): Node<IAutoMovieModelElement> => ({
          id,
          shape: {
            type: "strut",
            radius,
            from: {
              part: null,
              offset: {
                x: foot(sx, "width"),
                y: radius,
                z: foot(sz, "depth"),
              },
            },
            to: {
              part: "seat",
              align: { x, y: "min", z },
              offset: { x: scaled(scaled<never>(-1, sx), radius), z: scaled(scaled<never>(-1, sz), radius) },
            },
            round: true,
          },
          color: colors.legs,
        }),
      ),
      board("seat", seatWidth, shell, seatDepth),
      board(
        "back",
        sum(seatWidth, scaled(2, shell)),
        sum(difference(quantity<Dimension>("height"), seatHeight), shell),
        shell,
      ),
      ...SIDES.map(([id]) =>
        board(
          id,
          shell,
          sum(quantity<Dimension>("sideHeight"), shell),
          seatDepth,
        ),
      ),
      ...(tray
        ? [
            board(
              "tray",
              quantity<Dimension>("trayWidth"),
              quantity<Dimension>("trayThickness"),
              quantity<Dimension>("trayDepth"),
              colors.tray,
            ),
          ]
        : []),
    ],
    // The legs' round ends lie in the seat.
    fits: [{ parts: ["seat", ...LEGS.map(([id]) => id)], depth: radius }],
    connections: [
      {
        parent: { part: null, offset: { y: seatHeight } },
        child: { part: "seat", align: { y: "max" } },
      },
      {
        // The back's front face lies on the rear of the seat and the sides.
        parent: { part: "seat", align: { y: "min", z: "min" } },
        child: { part: "back", align: { y: "min", z: "max" } },
      },
      ...SIDES.map(
        ([part, edge, own]): Node<IAutoMovieModelConnection> => ({
          parent: { part: "seat", align: { x: edge, y: "min" } },
          child: { part, align: { x: own, y: "min" } },
        }),
      ),
      ...(tray
        ? [
            {
              parent: {
                part: "seat",
                align: { y: "max", z: "min" },
                offset: {
                  y: quantity<Dimension>("sideHeight"),
                  z: quantity<Dimension>("trayRoom"),
                },
              },
              child: { part: "tray", align: { y: "min", z: "min" } },
            } as const,
          ]
        : []),
    ],
    sites: touching([
      sitting({
        id: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width: seatWidth,
        depth: seatDepth,
      }),
      ...(tray
        ? [
            {
              id: "top",
              at: { part: "tray", align: { y: "max" } },
              width: quantity<Dimension>("trayWidth"),
              depth: quantity<Dimension>("trayDepth"),
            } as const,
          ]
        : []),
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "plastic",
    },
  };
}
