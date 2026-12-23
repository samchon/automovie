import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_BOARD } from "./CART_BOARD";
import { CART_COLORS } from "./CART_COLORS";
import { CART_WAGON } from "./CART_WAGON";
import type { AutoMovieArchetypeWagon } from "../../models/vehicles/land/AutoMovieArchetypeWagon";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartGear } from "./declareCartGear";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Four-wheeled wagon. */
export function createWagonArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWagon.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart("wagon", params, drawCart("wagon", params, seed), declareWagon());
}

/** An open body of boards on the running gear, with a tongue. */
function declareWagon(): ICartForm[] {
  const d = {
    bedDepth: { dimension: "bedDepth" },
    frontWheelDiameter: { dimension: "frontWheelDiameter" },
    length: { dimension: "length" },
    poleLength: { dimension: "poleLength" },
    track: { dimension: "track" },
    wheelbase: { dimension: "wheelbase" },
    wheelDiameter: { dimension: "wheelDiameter" },
    width: { dimension: "width" },
  } as const;
  const { drop, bed, lock } = CART_WAGON;
  const board: number = CART_BOARD;
  const radius = { operator: "*", left: 0.5, right: d.wheelDiameter } as const;
  const floor = { operator: "+", left: radius, right: bed } as const;
  // The end boards close over both side boards.
  const across = { operator: "+", left: d.width, right: { operator: "*", left: 2, right: board } } as const;
  const paint = { color: CART_COLORS.coachPaint };
  return [
    ...declareCartGear({
      wheelbase: d.wheelbase,
      track: d.track,
      radii: [{ operator: "*", left: 0.5, right: d.frontWheelDiameter }, radius],
      spokes: [12, 14],
      pole: d.poleLength,
      tip: drop,
      lock,
      surface: "steel",
    }),
    {
      ...declareBoxes<AutoMovieArchetypeCart.Dimension>([
        {
          // Centred over the middle of the wheelbase.
          id: "bed-floor",
          size: [d.width, 0.04, d.length],
          on: placeCart(
            0,
            { operator: "-", left: floor, right: 0.04 },
            { operator: "*", left: 0.5, right: d.wheelbase },
          ),
          by: { y: "min" },
          color: CART_COLORS.wood,
        },
        {
          id: "bed-left",
          size: [board, d.bedDepth, d.length],
          on: { part: "bed-floor", align: { x: "max", y: "max" } },
          by: { x: "min", y: "min" },
          ...paint,
        },
        {
          id: "bed-right",
          size: [board, d.bedDepth, d.length],
          on: { part: "bed-floor", align: { x: "min", y: "max" } },
          by: { x: "max", y: "min" },
          ...paint,
        },
        {
          id: "bed-front",
          size: [across, d.bedDepth, board],
          on: { part: "bed-floor", align: { y: "max", z: "max" } },
          by: { y: "min", z: "min" },
          ...paint,
        },
        {
          id: "bed-rear",
          size: [across, d.bedDepth, board],
          on: { part: "bed-floor", align: { y: "max", z: "min" } },
          by: { y: "min", z: "max" },
          ...paint,
        },
      ]),
      sites: [
        {
          id: "bed",
          kind: "surface",
          at: { part: "bed-floor", align: { y: "max" } },
          width: d.width,
          depth: d.length,
        },
      ],
    },
  ];
}
