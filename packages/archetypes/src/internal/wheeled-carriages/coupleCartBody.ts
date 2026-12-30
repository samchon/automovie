import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_WHEEL_CONSTRAINTS } from "./CART_WHEEL_CONSTRAINTS";
import type { ICartBody } from "./ICartBody";
import type { ICartTerms } from "./ICartTerms";
import { addCartTerms } from "./addCartTerms";

/**
 * The clearance between a body and its hubs. A bench cut to fit leaves its two hub gaps.
 *
 * @param track Between the wheels, centre to centre.
 */
export function coupleCartBody(
  track: ICartTerms,
  body: Pick<ICartBody, "half" | "constraints">,
): Row[] {
  const room: ICartTerms = addCartTerms(
    [1, track],
    [-1, { hubLength: 1 }],
    [-2, body.half],
  );
  return [
    ...CART_WHEEL_CONSTRAINTS,
    {
      terms: room,
      minimum: 0,
      reason: "The body lies between the wheels' hubs.",
    },
    ...body.constraints,
  ];
}

type Row = IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>;
