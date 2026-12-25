import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartBody } from "./ICartBody";
import { addCartTerms } from "./addCartTerms";
import { measureCartTerms } from "./measureCartTerms";

/**
 * How far a front corner of the body over a four-wheeler's pole lies from the hinge
 * of that pole, across, along, up and straight.
 */
export function deriveCartNose(
  body: Pick<ICartBody, "half" | "front" | "under">,
): NonNullable<IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>["laws"]> {
  return {
    noseAcross: measureCartTerms(body.half),
    noseAlong: measureCartTerms(
      addCartTerms([1, body.front], [-1, { wheelbase: 1, poleHitch: 1 }]),
    ),
    noseRise: measureCartTerms(
      addCartTerms([1, body.under], [-1, { frontWheelDiameter: 0.5 }]),
    ),
    noseReach: {
      type: "distance",
      offsets: ["noseAcross", "noseAlong", "noseRise"],
    },
  };
}
