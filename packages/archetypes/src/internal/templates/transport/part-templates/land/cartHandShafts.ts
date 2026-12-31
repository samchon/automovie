import { measureCartTerms } from "../../wheeled-carriages/measureCartTerms";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { facing } from "../mechanism/facing";
import { gripContact } from "../mechanism/gripContact";
import { minus } from "../mechanism/minus";
import { pointContact } from "../mechanism/pointContact";
import { sidePairs } from "../mechanism/sidePairs";
import { times } from "../mechanism/times";
import { CART_SIZE } from "./CART_SIZE";
import type { CartPaint } from "./CartPaint";
import type { ICartOutfit } from "./ICartOutfit";
import type { ICartStand } from "./ICartStand";
import { cartShafts } from "./cartShafts";

/**
 * Two shafts from the front of a body to the hands of the person who draws it.
 *
 * @param tip Their front ends ahead of the axle, metres.
 */
export function cartHandShafts(
  stand: Pick<ICartStand, "front" | "corner">,
  tip: PartMeasure,
  paint: CartPaint,
): ICartOutfit {
  const { gripHeight, gripLength } = CART_SIZE;
  const half: PartMeasure = times(0.5, CART_SIZE.shaftSpacing);
  const hold: PartMeasure = minus(tip, times(0.5, gripLength));
  const grip = (sign: 1 | -1) =>
    gripContact(
      gripLength,
      times(0.5, CART_SIZE.shaftDiameter),
      [times(sign, half), gripHeight, hold],
      facing("+y", "+z"),
    );
  return {
    solids: cartShafts(half, gripHeight, measureCartTerms(stand.front), tip, stand.corner, paint),
    sites: {
      leftGrip: grip(1),
      rightGrip: grip(-1),
      coupling: pointContact([0, gripHeight, hold], facing("+y")),
    },
    pairs: sidePairs("Grip"),
  };
}
