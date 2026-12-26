import type { IAutoMovieModelAnchor } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { UPRIGHT } from "../vehicle-structures/UPRIGHT";
import { declareBars } from "../vehicle-structures/declareBars";
import type { ICartForm } from "./ICartForm";
import type { ICartGear } from "./ICartGear";
import { drawCartPole } from "./drawCartPole";
import { reachCartPole } from "./reachCartPole";

/** The middle of the one axle, standing as the carrier does. */
const AXLE_MIDDLE: IAutoMovieModelAnchor = { part: "axle", axes: "model" };

/**
 * A pole fixed to a two-wheeler's axle, which it is drawn by.
 *
 * @param tip The height of its end above the ground, metres.
 */
export function declareCartPole(tip: ICartGear.Measure): ICartForm {
  return {
    parts: declareBars<AutoMovieArchetypeCart.Dimension>([
      {
        id: "pole",
        radius: scaled(0.5, quantity<AutoMovieArchetypeCart.Dimension>("poleDiameter")),
        from: AXLE_MIDDLE,
        to: reachCartPole(
          AXLE_MIDDLE,
          quantity<AutoMovieArchetypeCart.Dimension>("poleLength"),
          tip,
        ),
        color: "wood",
        density: MATERIAL_DENSITIES.ash,
      },
    ]),
    drawings: drawCartPole(quantity<AutoMovieArchetypeCart.Dimension>("poleLength")),
    // It starts in the axle's middle.
    fits: [
      {
        parts: ["axle", "pole"],
        depth: scaled(0.5, quantity<AutoMovieArchetypeCart.Dimension>("axleDiameter")),
      },
    ],
    sites: [
      {
        id: "coupling",
        at: { part: "pole", align: { y: "max" }, ...UPRIGHT },
      },
    ],
  };
}
