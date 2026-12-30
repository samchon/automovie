import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { AXLE } from "../vehicle-structures/AXLE";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareSpokedWheel } from "../vehicle-structures/declareSpokedWheel";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartForm } from "./ICartForm";
import type { ICartWheelPair } from "./ICartWheelPair";
import { placeCart } from "./placeCart";

/**
 * An axle that ends at its hubs' outer faces and its two wooden wheels under
 * iron tyres, each spinning on a knob.
 */
export function declareCartWheels(pair: ICartWheelPair): ICartForm {
  const { track, radius, spokes, z, prefix, spins, rides, surface } = pair;
  const hubLength = quantity<Dimension>("hubLength");
  const axle = scaled<Dimension>(0.5, quantity("axleDiameter"));
  const across = sum<Dimension>(track, hubLength);
  const wood = { color: "wood", density: MATERIAL_DENSITIES.ash };
  const wheels = CART_SIDES.map(({ side, sign }) =>
    declareSpokedWheel<Dimension>({
      id: `${prefix}wheel-${side}`,
      names: { hub: `${prefix}hub-${side}`, spoke: `${prefix}spoke-${side}` },
      at: { ...placeCart(scaled(scaled<never>(0.5, sign), track), radius, z), ...AXLE },
      radius,
      build: {
        width: quantity("wheelWidth"),
        tyre: quantity("tyreDepth"),
        rim: quantity("rimDepth"),
        hub: scaled(0.5, quantity<Dimension>("hubDiameter")),
        hubLength,
        axle,
        spoke: scaled(0.5, quantity<Dimension>("spokeDiameter")),
        spokes,
      },
      finish: {
        tyre: {
          color: "metal",
          density: MATERIAL_DENSITIES.wroughtIron,
          ...(surface === undefined ? {} : { surface }),
        },
        rim: wood,
        spoke: { color: "paint", density: MATERIAL_DENSITIES.ash },
      },
    }),
  );
  return {
    parts: [
      ...declareBars<Dimension>([
        {
          id: `${prefix}axle`,
          radius: axle,
          from: placeCart(scaled(-0.5, across), radius, z),
          to: placeCart(scaled(0.5, across), radius, z),
          color: "metal",
          density: MATERIAL_DENSITIES.wroughtIron,
        },
      ]),
      ...wheels.flatMap((wheel) => wheel.parts),
    ],
    fits: wheels.flatMap((wheel) => wheel.fits),
    connections: wheels.flatMap((wheel) => wheel.connections),
    repeats: wheels.flatMap((wheel) => wheel.repeats),
    pairs: [spins],
    joints: CART_SIDES.map(({ side }, k) => ({
      id: spins[k]!,
      kind: "hinge",
      at: { part: `${prefix}wheel-${side}`, ...AXLE },
      carries: wheels[k]!.moving,
      travel: 360,
      rollingRadius: radius,
      ...(pair.strength === undefined ? {} : { strength: pair.strength }),
      rides: rides ?? null,
    })),
  };
}

type Dimension = AutoMovieArchetypeCart.Dimension;
