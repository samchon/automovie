import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeLimber } from "../../models/vehicles/land/AutoMovieArchetypeLimber";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_COLORS } from "./CART_COLORS";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

type Dimension = AutoMovieArchetypeCart.Dimension;
type Bind<T> = IAutoMovieModelDeclaration.IBind<T, Dimension>;

/** The frame's authored width and thickness, metres. */
const FRAME = { width: 0.5, height: 0.08 } as const;

/** The pintle's authored length behind the frame and where a trail hangs, metres. */
const PINTLE = { length: 0.1, hook: 0.08 } as const;

/** Two-wheeled towing limber. */
export function createLimberArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLimber.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    "limber",
    params,
    drawCart("limber", params, seed),
    declareLimber(params.spokes ?? 14),
  );
}

/**
 * A frame on one axle carrying the hollow ammunition chest under its lid, with a
 * pole ahead and the pintle hook behind.
 */
function declareLimber(spokes: number): ICartForm[] {
  const board = quantity<Dimension>("board");
  const inside = quantity<Dimension>("chestWidth");
  const chestDepth = quantity<Dimension>("chestDepth");
  const rear = quantity<Dimension>("frameRear");
  const pintle = quantity<Dimension>("pintleHeight");
  const radius = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  // The chest's outside, its boards included, sits on the frame.
  const width = sum(quantity<Dimension>("chestLength"), scaled(2, board));
  const depth = sum(inside, scaled(2, board));
  const paint = { color: CART_COLORS.paint, density: MATERIAL_DENSITIES.pine };
  const wood = { color: CART_COLORS.wood, density: MATERIAL_DENSITIES.oak };
  const { parts, connections } = declareBoxes<Dimension>([
    {
      id: "frame",
      size: [FRAME.width, FRAME.height, quantity("length")],
      // A rear's length behind the axle's middle.
      on: { part: "axle", axes: "model", offset: { z: scaled(-1, rear) } },
      by: { x: "center", y: "min", z: "min" },
      ...wood,
    },
    {
      // The chest's floor, over the axle: a rear's length ahead of the frame's end.
      id: "chest",
      size: [width, board, depth],
      on: {
        part: "frame",
        align: { y: "max", z: "min" },
        offset: { z: rear },
      },
      by: { y: "min" },
      ...paint,
    },
    ...(["min", "max"] as const).map((end): Bind<IBoxRow> => ({
      id: end === "max" ? "chest-front" : "chest-back",
      size: [width, chestDepth, board],
      on: { part: "chest", align: { y: "max", z: end } },
      by: { y: "min", z: end },
      ...paint,
    })),
    ...CART_SIDES.map(({ side, sign }): Bind<IBoxRow> => ({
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
  return [
    {
      parts: [
        ...parts,
        ...declareBars<Dimension>([
          {
            id: "pole",
            radius: 0.04,
            // Ahead from the middle of the frame's front end.
            from: { part: "frame", align: { z: "max" } },
            to: {
              part: "frame",
              align: { z: "max" },
              offset: { z: quantity("poleLength") },
            },
            color: CART_COLORS.wood,
            density: MATERIAL_DENSITIES.ash,
          },
          {
            id: "pintle",
            radius: 0.02,
            from: placeCart(0, pintle, scaled(-1, rear)),
            to: placeCart(0, pintle, scaled(-1, sum(rear, PINTLE.length))),
            color: CART_COLORS.metal,
            density: MATERIAL_DENSITIES.wroughtIron,
          },
        ]),
      ],
      connections,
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
        {
          id: "seat",
          kind: "seat",
          at: { part: "chest-lid", align: { y: "max", z: "max" }, axes: "model" },
          depth,
          width,
        },
        {
          // The chest's floor inside, where ammunition is packed.
          id: "load",
          kind: "surface",
          at: { part: "chest", align: { y: "max" } },
          width: quantity("chestLength"),
          depth: inside,
        },
        {
          id: "coupling",
          kind: "hook",
          at: { part: "pole", align: { y: "max" }, axes: "model" },
        },
        {
          id: "pintle",
          kind: "hook",
          at: placeCart(0, pintle, difference(scaled(-1, rear), PINTLE.hook)),
        },
      ],
    },
    declareCartWheels({
      track: quantity("track"),
      radius,
      spokes,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
      strength: FREE_AXLE,
    }),
  ];
}
