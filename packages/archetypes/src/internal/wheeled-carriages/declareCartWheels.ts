import type { IAutoMovieModelAnchor, IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { AXLE } from "../vehicle-structures/AXLE";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import type { ICartWheelPair } from "./ICartWheelPair";
import { placeCart } from "./placeCart";

/** An axle and its two spoked wheels, each spinning on a knob. */
export function declareCartWheels(pair: ICartWheelPair): ICartForm {
  const { track, radius, spokes, z, prefix, spins, rides, surface } = pair;
  const numbers: number[] = Array.from({ length: spokes }, (_, n) => n);
  return {
    parts: declareBars<AutoMovieArchetypeCart.Dimension>([
      {
        id: `${prefix}axle`,
        radius: 0.03,
        from: placeCart({ operator: "*", left: -0.5, right: track }, radius, z),
        to: placeCart({ operator: "*", left: 0.5, right: track }, radius, z),
        color: AutoMovieArchetypeCart.COLORS.metal,
      },
      ...CART_SIDES.flatMap(({ side, sign }): IAutoMovieModelDeclaration.IBind<IBarRow, AutoMovieArchetypeCart.Dimension>[] => {
        // The axle's end on this side, which the wheel and its spokes sit on.
        const end: IAutoMovieModelAnchor = {
          part: `${prefix}axle`,
          // The axle's own `Y` runs between its ends, left to right.
          align: { y: sign > 0 ? "max" : "min" },
          axes: "model",
        };
        return [
          {
            id: `${prefix}wheel-${side}`,
            radius,
            from: { ...end, offset: { x: -0.03 } },
            to: { ...end, offset: { x: 0.03 } },
            color: AutoMovieArchetypeCart.COLORS.wood,
            // Authored, against the other parts: a spoked wheel fills a fifth of this disc.
            density: 0.2,
            ...(surface === undefined ? {} : { surface }),
          },
          {
            // One spoke from the hub out to the rim, in the frame of its copy.
            id: `${prefix}spoke-${side}`,
            radius: 0.012,
            from: { part: null },
            to: { part: null, reach: { x: radius } },
            color: AutoMovieArchetypeCart.COLORS.paint,
          },
        ];
      }),
    ]),
    // The spokes stand round the axle, equal turns about its own `Y`, 35 mm out
    // from the axle's end.
    repeats: CART_SIDES.map(({ side, sign }) => ({
      parts: [`${prefix}spoke-${side}`],
      at: {
        part: `${prefix}axle`,
        align: { y: sign > 0 ? "max" : "min" },
        offset: { y: sign * 0.035 },
      },
      course: { type: "circle" },
      count: spokes,
    })),
    joints: CART_SIDES.map(({ side }, k) => ({
      id: spins[k]!,
      kind: "knob",
      at: { part: `${prefix}wheel-${side}`, ...AXLE },
      carries: [
        `${prefix}wheel-${side}`,
        ...numbers.map((n) => `${prefix}spoke-${side}-${n}`),
      ],
      travel: 360,
      rides: rides ?? null,
    })),
  };
}
