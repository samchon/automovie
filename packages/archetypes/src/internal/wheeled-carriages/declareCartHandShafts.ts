import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartBody } from "./ICartBody";
import type { ICartForm } from "./ICartForm";
import type { ICartGear } from "./ICartGear";
import { declareCartShafts } from "./declareCartShafts";
import { joinCartShafts } from "./joinCartShafts";
import { measureCartTerms } from "./measureCartTerms";
import { placeCart } from "./placeCart";

/**
 * Two shafts from the front of a body to the hands of a person who draws it.
 *
 * @param tip Their front ends ahead of the axle, metres.
 */
export function declareCartHandShafts(
  body: ICartBody,
  tip: ICartGear.Measure,
): ICartForm {
  const height = quantity<Dimension>("gripHeight");
  const grip = quantity<Dimension>("gripLength");
  const half = scaled(0.5, quantity<Dimension>("shaftSpacing"));
  const hold = difference(tip, scaled(0.5, grip));
  return {
    parts: declareCartShafts({
      half,
      height,
      from: measureCartTerms(body.front),
      to: tip,
      floor: body.floor,
    }),
    fits: joinCartShafts(body.floor),
    pairs: [["leftGrip", "rightGrip"]],
    sites: [
      ...CART_SIDES.map(({ side, sign }) => ({
        id: `${side}Grip` as const,
        symmetry: "round" as const,
        at: {
          ...placeCart(scaled(sign, half), height, hold),
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: quantity<Dimension>("shaftDiameter"),
        length: grip,
      })),
      { id: "coupling", at: placeCart(0, height, hold) },
    ],
  };
}

type Dimension = AutoMovieArchetypeCart.Dimension;
