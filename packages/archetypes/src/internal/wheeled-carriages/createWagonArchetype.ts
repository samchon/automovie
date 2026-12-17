import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeWagon } from "../../vehicles/land/AutoMovieArchetypeWagon";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartGear } from "./declareCartGear";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Four-wheeled wagon. */
export function createWagonArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeWagon.Affordance,
  AutoMovieArchetypeWagon.Dimension
> {
  const dimensions = drawCart("wagon", params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCart(
      dimensions.value,
      params.id,
      declareWagon(
        dimensions.value.values as Readonly<
          Record<AutoMovieArchetypeCart.Dimension, number>
        >,
      ),
    ),
  );
}

/** An open body of boards on the running gear, with a tongue. */
function declareWagon(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm[] {
  const { drop, bed, lock } = AutoMovieArchetypeCart.WAGON;
  const board: number = AutoMovieArchetypeCart.BOARD;
  const floor: number = d.wheelDiameter / 2 + bed;
  const half: number = d.width / 2;
  const paint = { color: AutoMovieArchetypeCart.COLORS.coachPaint };
  return [
    ...declareCartGear({
      wheelbase: d.wheelbase,
      track: d.track,
      radii: [d.frontWheelDiameter / 2, d.wheelDiameter / 2],
      spokes: [12, 14],
      pole: d.poleLength,
      tip: drop,
      lock,
      surface: "steel",
    }),
    {
      ...declareBoxes([
        {
          // Centred over the middle of the wheelbase.
          id: "bed-floor",
          size: [2 * half, 0.04, d.length],
          on: placeCart(0, floor - 0.04, d.wheelbase / 2),
          by: { y: "min" },
          color: AutoMovieArchetypeCart.COLORS.wood,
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
          size: [2 * (half + board), d.bedDepth, board],
          on: { part: "bed-floor", align: { y: "max", z: "max" } },
          by: { y: "min", z: "min" },
          ...paint,
        },
        {
          id: "bed-rear",
          size: [2 * (half + board), d.bedDepth, board],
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
