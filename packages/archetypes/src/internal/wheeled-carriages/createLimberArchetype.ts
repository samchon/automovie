import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeLimber } from "../../models/vehicles/land/AutoMovieArchetypeLimber";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { declareBars } from "../vehicle-structures/declareBars";
import { CART_COLORS } from "./CART_COLORS";
import type { ICartForm } from "./ICartForm";
import { declareCart } from "./declareCart";
import { declareCartChest } from "./declareCartChest";
import { declareCartPintle } from "./declareCartPintle";
import { designCart } from "./designCart";
import { rollCartOnOneAxle } from "./rollCartOnOneAxle";

type Dimension = AutoMovieArchetypeCart.Dimension;

/**
 * Two-wheeled towing limber: a chest on a frame, with a pole level ahead of the frame
 * and a hook behind it.
 */
export function createLimberArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLimber.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  return declareCart(
    designCart(
      "limber",
      rollCartOnOneAxle(
        declareCartChest("axle"),
        [declareFramePole(), declareCartPintle()],
        { track: 1 },
        params.spokes ?? 14,
      ),
      params,
    ),
    params,
    seed,
  );
}

/** Ahead from the middle of the frame's front end. */
function declareFramePole(): ICartForm {
  return {
    parts: declareBars<Dimension>([
      {
        id: "pole",
        radius: scaled(0.5, quantity<Dimension>("poleDiameter")),
        from: { part: "frame", align: { z: "max" } },
        to: {
          part: "frame",
          align: { z: "max" },
          offset: { z: quantity<Dimension>("poleLength") },
        },
        color: CART_COLORS.wood,
        density: MATERIAL_DENSITIES.ash,
      },
    ]),
    sites: [
      {
        id: "coupling",
        at: { part: "pole", align: { y: "max" }, axes: "model" },
      },
    ],
  };
}
