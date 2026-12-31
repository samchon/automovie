import type { ICartTerms } from "../../wheeled-carriages/ICartTerms";
import { coupleCartBody } from "../../wheeled-carriages/coupleCartBody";
import { measureCartTerms } from "../../wheeled-carriages/measureCartTerms";
import { sidePairs } from "../mechanism/sidePairs";
import { times } from "../mechanism/times";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";
import type { ICartStand } from "./ICartStand";
import type { ICartWheelStock } from "./ICartWheelStock";
import { cartWheels } from "./cartWheels";

/**
 * A body on one axle, whose two wheels spin by themselves.
 *
 * @param track Between the wheels, centre to centre.
 * @param spokes How many spokes each wheel has.
 */
export function cartOnOneAxle(
  stand: ICartStand,
  track: ICartTerms,
  spokes: number,
  stock: ICartWheelStock,
  paint: CartPaint,
): ICartOutfit {
  const { axle, members } = cartWheels(
    {
      track: measureCartTerms(track),
      radius: times(0.5, CART_SIZE.wheelDiameter),
      z: 0,
      spokes,
      spins: ["leftSpin", "rightSpin"],
      stock,
    },
    paint,
  );
  return {
    solids: { ...stand.solids, axle },
    ...(stand.sites === undefined ? {} : { sites: stand.sites }),
    members: { ...stand.members, ...members },
    ...(stand.couplings === undefined ? {} : { couplings: stand.couplings }),
    pairs: [...sidePairs("Spin"), ...(stand.pairs ?? [])],
    constraints: coupleCartBody(track, stand),
  };
}
