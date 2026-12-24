import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { CART_COLORS } from "./CART_COLORS";
import { CART_SIDES } from "./CART_SIDES";
import type { ICartGear } from "./ICartGear";
import { placeCart } from "./placeCart";

type Dimension = AutoMovieArchetypeCart.Dimension;

/** Where a pair of level shafts runs, metres. */
interface IShafts {
  /** Each shaft's middle from the centre plane. */
  half: ICartGear.Measure;

  /** The shafts' middles above the ground. */
  height: ICartGear.Measure;

  /** Their rear and front ends ahead of the axle. */
  from: ICartGear.Measure;
  to: ICartGear.Measure;

  /** The body's part from whose front corners a strut runs to each. */
  floor: string;
}

/** Two shafts ahead of a two-wheeler, each on a strut from a corner of its body. */
export function declareCartShafts(
  shafts: IShafts,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>[] {
  const { half, height, from, to, floor } = shafts;
  const bar = {
    radius: scaled(0.5, quantity<Dimension>("shaftDiameter")),
    color: CART_COLORS.wood,
    density: MATERIAL_DENSITIES.ash,
  };
  return declareBars<Dimension>(
    CART_SIDES.flatMap(
      ({ side, sign }): IAutoMovieModelDeclaration.IBind<IBarRow, Dimension>[] => [
        {
          id: `shaft-${side}`,
          from: placeCart(scaled(sign, half), height, from),
          to: placeCart(scaled(sign, half), height, to),
          ...bar,
        },
        {
          id: `strut-${side}`,
          from: {
            part: floor,
            align: { x: sign > 0 ? "max" : "min", y: "max", z: "max" },
            axes: "model",
          },
          to: { part: `shaft-${side}`, align: { y: "min" } },
          ...bar,
        },
      ],
    ),
  );
}
