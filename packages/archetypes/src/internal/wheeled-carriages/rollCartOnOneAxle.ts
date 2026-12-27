import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { ICartBody } from "./ICartBody";
import type { ICartBuild } from "./ICartBuild";
import type { ICartForm } from "./ICartForm";
import type { ICartTerms } from "./ICartTerms";
import { coupleCartBody } from "./coupleCartBody";
import { declareCartWheels } from "./declareCartWheels";
import { measureCartTerms } from "./measureCartTerms";

/**
 * A body on one axle with what it is drawn by.
 *
 * @param track Between the wheels, centre to centre.
 * @param spokes How many spokes each wheel has.
 * @param constraints The rows of what draws it.
 */
export function rollCartOnOneAxle(
  body: ICartBody,
  drawn: readonly ICartForm[],
  track: ICartTerms,
  spokes: number,
  constraints: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[] = [],
): ICartBuild {
  return {
    forms: [
      body.form,
      ...drawn,
      declareCartWheels({
        track: measureCartTerms(track),
        radius: scaled(
          0.5,
          quantity<AutoMovieArchetypeCart.Dimension>("wheelDiameter"),
        ),
        spokes,
        z: 0,
        prefix: "",
        spins: ["leftSpin", "rightSpin"],
        strength: FREE_AXLE,
      }),
    ],
    constraints: [...coupleCartBody(track, body), ...constraints],
  };
}
