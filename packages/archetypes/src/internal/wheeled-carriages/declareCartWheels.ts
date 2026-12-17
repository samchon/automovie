import { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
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
  // A bar through the hub draws two opposite spokes.
  const bars: number[] = Array.from({ length: spokes / 2 }, (_, n) => n);
  return {
    parts: declareBars([
      {
        id: `${prefix}axle`,
        radius: 0.03,
        from: placeCart(-track / 2, radius, z),
        to: placeCart(track / 2, radius, z),
        color: AutoMovieArchetypeCart.COLORS.metal,
      },
      ...CART_SIDES.flatMap(({ side, sign }): IBarRow[] => {
        const x: number = (sign * track) / 2;
        return [
          {
            id: `${prefix}wheel-${side}`,
            radius,
            from: placeCart(x - 0.03, radius, z),
            to: placeCart(x + 0.03, radius, z),
            color: AutoMovieArchetypeCart.COLORS.wood,
            density: 0.2,
            ...(surface === undefined ? {} : { surface }),
          },
          ...bars.map((n): IBarRow => {
            const hub = {
              ...placeCart(x + sign * 0.035, radius, z),
              turn: { x: (360 * n) / spokes },
            };
            return {
              id: `${prefix}spoke-${side}-${n}`,
              radius: 0.012,
              from: { ...hub, reach: { y: -radius } },
              to: { ...hub, reach: { y: radius } },
              color: AutoMovieArchetypeCart.COLORS.paint,
            };
          }),
        ];
      }),
    ]),
    joints: CART_SIDES.map(({ side }, k) => ({
      id: spins[k]!,
      kind: "knob",
      at: { part: `${prefix}wheel-${side}`, ...AXLE },
      carries: [
        `${prefix}wheel-${side}`,
        ...bars.map((n) => `${prefix}spoke-${side}-${n}`),
      ],
      travel: 360,
      ...(rides === undefined ? {} : { rides }),
    })),
  };
}
