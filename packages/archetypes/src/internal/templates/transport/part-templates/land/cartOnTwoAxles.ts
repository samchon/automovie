import { CART_FRONT_CONSTRAINTS } from "../../wheeled-carriages/CART_FRONT_CONSTRAINTS";
import { addCartTerms } from "../../wheeled-carriages/addCartTerms";
import { coupleCartBody } from "../../wheeled-carriages/coupleCartBody";
import { measureCartTerms } from "../../wheeled-carriages/measureCartTerms";
import { BY_VOLUME } from "../mechanism/BY_VOLUME";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { blockSolid } from "../mechanism/blockSolid";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";
import type { ICartStand } from "./ICartStand";
import type { ICartWheelStock } from "./ICartWheelStock";
import { cartGear } from "./cartGear";

/**
 * An open body on two axles. The front one turns under a bolster until a wheel comes beside the
 * body, and carries a pole that rises until it comes under the body.
 *
 * @param spokes How many spokes a front and a hind wheel have.
 */
export function cartOnTwoAxles(
  stand: ICartStand,
  spokes: readonly [front: number, hind: number],
  stock: ICartWheelStock,
  paint: CartPaint,
): ICartOutfit {
  const { wheelbase, bolsterDepth } = CART_SIZE;
  const gear: ICartOutfit = cartGear(
    { track: { track: 1 }, spokes, stock, edge: stand, level: false, locked: false },
    paint,
  );
  const side: PartMeasure = times(0.5, stand.bolster);
  return {
    ...gear,
    solids: {
      ...stand.solids,
      ...gear.solids,
      // The front axle turns under it, and it leaves the pole ahead of it free to rise.
      bolsterFront: blockSolid(
        "oak",
        [
          times(-1, side),
          plus(times(0.5, CART_SIZE.frontWheelDiameter), times(0.5, CART_SIZE.axleDiameter)),
          minus(wheelbase, bolsterDepth),
        ],
        [side, measureCartTerms(stand.under), wheelbase],
        { ...BY_VOLUME, color: paint.wood },
      ),
    },
    ...(stand.sites === undefined ? {} : { sites: stand.sites }),
    members: { ...stand.members, ...gear.members },
    ...(stand.couplings === undefined ? {} : { couplings: stand.couplings }),
    opposed: gear.opposed,
    pairs: [...(gear.pairs ?? []), ...(stand.pairs ?? [])],
    constraints: [
      ...coupleCartBody({ track: 1 }, stand),
      ...CART_FRONT_CONSTRAINTS,
      {
        terms: addCartTerms(
          [1, stand.under],
          [-1, { frontWheelDiameter: 0.5, axleDiameter: 0.5 }],
        ),
        minimum: 0.01,
        reason: "The body's floor lies over the front axle.",
      },
      {
        terms: addCartTerms([1, stand.front], [-1, { wheelbase: 1, poleHitch: 1 }]),
        minimum: 0,
        reason: "The body reaches ahead of the pole's hinge, where the raised pole meets it.",
      },
    ],
  };
}
