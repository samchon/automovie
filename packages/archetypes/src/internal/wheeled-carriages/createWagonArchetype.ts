import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeWagon } from "../../vehicles/land/AutoMovieArchetypeWagon";
import { boxBetween } from "../vehicle-structures/boxBetween";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartGear } from "./declareCartGear";
import { drawCart } from "./drawCart";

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
  const rear: number = (d.wheelbase - d.length) / 2;
  const front: number = (d.wheelbase + d.length) / 2;
  const paint = { color: AutoMovieArchetypeCart.COLORS.coachPaint };
  const wall = [floor, floor + d.bedDepth] as const;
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
        boxBetween("bed-floor", [-half, half], [floor - 0.04, floor], [rear, front], {
          color: AutoMovieArchetypeCart.COLORS.wood,
        }),
        boxBetween("bed-left", [half, half + board], wall, [rear, front], paint),
        boxBetween("bed-right", [-half - board, -half], wall, [rear, front], paint),
        boxBetween(
          "bed-front",
          [-half - board, half + board],
          wall,
          [front, front + board],
          paint,
        ),
        boxBetween(
          "bed-rear",
          [-half - board, half + board],
          wall,
          [rear - board, rear],
          paint,
        ),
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
