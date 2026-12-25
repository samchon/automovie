import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sitting } from "../contact-surfaces/sitting";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartBody } from "./ICartBody";
import type { ICartTerms } from "./ICartTerms";
import { measureCartTerms } from "./measureCartTerms";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Row = IAutoMovieModelDeclaration.IBind<IBoxRow, Dimension>;

/**
 * A frame on the axle that carries a hollow chest over it, under a lid that opens at
 * its rear edge and is sat on while closed.
 *
 * @param axle The part of the axle under the chest.
 */
export function declareCartChest(axle: string): ICartBody {
  const board = quantity<Dimension>("board");
  const inside = quantity<Dimension>("chestWidth");
  const chestDepth = quantity<Dimension>("chestDepth");
  const rear = quantity<Dimension>("frameRear");
  const frameWidth = quantity<Dimension>("frameWidth");
  // The chest's outside, its boards included, sits on the frame.
  const half: ICartTerms = { chestLength: 0.5, board: 1 };
  const width = scaled(2, measureCartTerms(half));
  const depth = measureCartTerms({ chestWidth: 1, board: 2 });
  const paint = { color: "paint", density: MATERIAL_DENSITIES.pine };
  const wood = { color: "wood", density: MATERIAL_DENSITIES.oak };
  const boxes = declareBoxes<Dimension>([
    {
      id: "frame",
      size: [frameWidth, quantity<Dimension>("frameHeight"), quantity<Dimension>("length")],
      // A rear's length behind the axle's middle.
      on: { part: axle, axes: "model", offset: { z: scaled(-1, rear) } },
      by: { x: "center", y: "min", z: "min" },
      ...wood,
    },
    {
      // The chest's floor, over the axle: a rear's length ahead of the frame's end.
      id: "chest",
      size: [width, board, depth],
      on: { part: "frame", align: { y: "max", z: "min" }, offset: { z: rear } },
      by: { y: "min" },
      ...paint,
    },
    ...(["min", "max"] as const).map((end): Row => ({
      id: end === "max" ? "chest-front" : "chest-back",
      size: [width, chestDepth, board],
      on: { part: "chest", align: { y: "max", z: end } },
      by: { y: "min", z: end },
      ...paint,
    })),
    ...CART_SIDES.map(({ side, sign }): Row => ({
      id: `chest-${side}`,
      size: [board, chestDepth, inside],
      on: { part: "chest", align: { x: sign > 0 ? "max" : "min", y: "max" } },
      by: { x: sign > 0 ? "max" : "min", y: "min" },
      ...paint,
    })),
    {
      id: "chest-lid",
      size: [width, board, depth],
      on: { part: "chest", align: { y: "max" }, offset: { y: chestDepth } },
      by: { y: "min" },
      ...paint,
    },
  ]);
  return {
    form: {
      ...boxes,
      fits: [
        {
          parts: [axle, "frame"],
          depth: scaled(0.5, quantity<Dimension>("axleDiameter")),
        },
      ],
      joints: [
        {
          id: "chest",
          kind: "hinge",
          at: {
            part: "chest-lid",
            align: { y: "max", z: "min" },
            facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          },
          carries: ["chest-lid"],
          travel: 90,
          rides: null,
        },
      ],
      sites: [
        sitting({
          id: "seat",
          at: { part: "chest-lid", align: { y: "max", z: "max" }, axes: "model" },
          depth,
          width,
        }),
        {
          // The chest's floor inside, where the load is packed.
          id: "load",
          at: { part: "chest", align: { y: "max" } },
          width: quantity<Dimension>("chestLength"),
          depth: inside,
        },
      ],
    },
    floor: "frame",
    half,
    front: { length: 1, frameRear: -1 },
    under: { wheelDiameter: 0.5 },
    bolster: frameWidth,
    beside: ["frame", "chest", "chest-left", "chest-right", "chest-front"],
    over: ["frame", "chest", "chest-front"],
    constraints: [
      {
        terms: { frameRear: 1, chestWidth: -0.5, board: -1 },
        minimum: 0,
        reason: "The chest stands on the frame.",
      },
      {
        terms: { length: 1, frameRear: -1, chestWidth: -0.5, board: -1 },
        minimum: 0,
        reason: "The chest stands on the frame ahead of the axle too.",
      },
    ],
  };
}
