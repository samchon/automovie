import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeRickshaw } from "../../vehicles/land/AutoMovieArchetypeRickshaw";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { boxBetween } from "../vehicle-structures/boxBetween";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartWheels } from "./declareCartWheels";
import { drawCart } from "./drawCart";
import { placeCart } from "./placeCart";

/** Pedestrian-drawn rickshaw. */
export function createRickshawArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRickshaw.Affordance,
  AutoMovieArchetypeRickshaw.Dimension
> {
  const dimensions = drawCart("rickshaw", params, seed);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCart(
      dimensions.value,
      params.id,
      declareRickshaw(
        dimensions.value.values as Readonly<
          Record<AutoMovieArchetypeCart.Dimension, number>
        >,
      ),
    ),
  );
}

/**
 * A seat over the axle, a footboard ahead of it and two shafts reaching
 * forward to the runner's hands.
 */
function declareRickshaw(
  d: Readonly<Record<AutoMovieArchetypeCart.Dimension, number>>,
): ICartForm[] {
  const radius: number = d.wheelDiameter / 2;
  const half: number = AutoMovieArchetypeCart.RICKSHAW_SEAT_WIDTH / 2;
  const seat: number = AutoMovieArchetypeCart.RICKSHAW_SEAT;
  const front: number = 0.2;
  const board: number = front + AutoMovieArchetypeCart.RICKSHAW_FOOTBOARD;
  const tip: number = d.length - radius;
  const hold: number = tip - AutoMovieArchetypeCart.RICKSHAW_HOLD / 2;
  const paint = { color: AutoMovieArchetypeCart.COLORS.paint };
  const wood = { color: AutoMovieArchetypeCart.COLORS.wood };
  const cloth = { color: AutoMovieArchetypeCart.COLORS.cloth, density: 0.2 };
  const across = [-half, half] as const;
  const sitting = [front - 0.45, front] as const;
  const { parts, connections } = declareBoxes([
    boxBetween("floor", across, [radius, radius + 0.04], [-0.25, board], paint),
    boxBetween("seat-box", across, [radius, seat - 0.05], sitting, paint),
    boxBetween("cushion", across, [seat - 0.05, seat], sitting, cloth),
    boxBetween(
      "backrest",
      across,
      [seat, seat + 0.45],
      [front - 0.5, front - 0.45],
      cloth,
    ),
  ]);
  return [
    {
      parts: [
        ...parts,
        ...declareBars(
          CART_SIDES.flatMap(({ side, sign }): IBarRow[] => {
            const x: number = (sign * AutoMovieArchetypeCart.RICKSHAW_SHAFTS) / 2;
            return [
              {
                id: `shaft-${side}`,
                radius: AutoMovieArchetypeCart.SHAFT_RADIUS,
                from: placeCart(x, d.gripHeight, board),
                to: placeCart(x, d.gripHeight, tip),
                ...wood,
              },
              {
                id: `strut-${side}`,
                radius: AutoMovieArchetypeCart.SHAFT_RADIUS,
                from: placeCart(sign * half, radius + 0.04, board),
                to: placeCart(x, d.gripHeight, board),
                ...wood,
              },
            ];
          }),
        ),
      ],
      connections,
      sites: [
        {
          id: "seat",
          kind: "seat",
          at: placeCart(0, seat, front),
          depth: 0.45,
          width: 2 * half,
          back: 0.45,
        },
        {
          id: "footboard",
          kind: "surface",
          at: placeCart(0, radius + 0.04, (front + board) / 2),
          width: 2 * half,
          depth: board - front,
        },
        ...CART_SIDES.map(({ side, sign }) => ({
          id: `${side}Shaft` as const,
          kind: "handle" as const,
          symmetry: "round" as const,
          at: {
            ...placeCart(
              (sign * AutoMovieArchetypeCart.RICKSHAW_SHAFTS) / 2,
              d.gripHeight,
              hold,
            ),
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
          },
          grip: "power" as const,
          aperture: 2 * AutoMovieArchetypeCart.SHAFT_RADIUS,
          length: AutoMovieArchetypeCart.RICKSHAW_HOLD,
        })),
        { id: "coupling", kind: "hook", at: placeCart(0, d.gripHeight, hold) },
      ],
    },
    declareCartWheels({
      track: d.width - AutoMovieArchetypeUnits.INCH,
      radius,
      spokes: 12,
      z: 0,
      prefix: "",
      spins: ["leftSpin", "rightSpin"],
    }),
  ];
}
