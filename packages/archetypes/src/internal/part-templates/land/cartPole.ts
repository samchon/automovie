import { difference } from "../../authored-measures/difference";
import { quotient } from "../../authored-measures/quotient";
import { scaled } from "../../authored-measures/scaled";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { facing } from "../mechanism/facing";
import { pointContact } from "../mechanism/pointContact";
import { product } from "../mechanism/product";
import { times } from "../mechanism/times";
import { tubeSolid } from "../mechanism/tubeSolid";
import { turning } from "../mechanism/turning";
import { CART_SIZE } from "./CART_SIZE";
import type { CartName } from "./CartName";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";

/**
 * A pole fixed in the middle of the one axle, which rises ahead to the height of its end.
 *
 * @param yoked Whether that end lies at the yoke of the animals that draw it.
 */
export function cartPole(yoked: boolean, paint: CartPaint): ICartOutfit {
  const { poleLength, poleSlope, tongueHeight } = CART_SIZE;
  const foot = scaled<CartName>(0.5, CART_SIZE.wheelDiameter);
  const ahead: PartMeasure = product(poleLength, { function: "cos", of: poleSlope });
  return {
    solids: {
      pole: tubeSolid("ash", [times(0.5, CART_SIZE.poleDiameter), 0], poleLength, [0, foot, 0], {
        ...BY_VOLUME,
        color: paint.wood,
        turn: turning("x", times(-1, poleSlope), facing("+z")),
      }),
    },
    sites: { coupling: pointContact([0, tongueHeight, ahead], facing("+y")) },
    laws: {
      poleSlope: {
        function: "asin",
        of: quotient<CartName>(difference<CartName>(tongueHeight, foot), poleLength),
      },
      ...(yoked
        ? {
            yokeGap: difference<CartName>(tongueHeight, CART_SIZE.yokeHeight),
          }
        : {}),
    },
    constraints: yoked
      ? [
          {
            terms: { yokeGap: 1 },
            minimum: 0,
            maximum: 0,
            reason: "The pole ends at the yoke on the animals' withers.",
          },
        ]
      : [],
  };
}
