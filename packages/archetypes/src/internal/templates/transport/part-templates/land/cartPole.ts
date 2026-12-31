import { difference } from "../../authored-measures/difference";
import { scaled } from "../../authored-measures/scaled";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import { facing } from "../mechanism/facing";
import { pointContact } from "../mechanism/pointContact";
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
  return {
    solids: {
      pole: tubeSolid("ash", [times(0.5, CART_SIZE.poleDiameter), 0], poleLength, [0, foot, 0], {
        ...BY_VOLUME,
        color: paint.wood,
        turn: turning("x", times(-1, poleSlope), facing("+z")),
      }),
    },
    sites: { coupling: pointContact([0, tongueHeight, CART_SIZE.poleRun], facing("+y")) },
    laws: {
      poleRise: difference<CartName>(tongueHeight, foot),
      poleRun: { type: "offset", distance: "poleLength", perpendicular: "poleRise", sense: "positive" },
      poleSlope: { type: "inclination", rise: "poleRise", run: "poleRun" },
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
