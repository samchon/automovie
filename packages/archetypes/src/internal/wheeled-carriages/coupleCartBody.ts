import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_WHEEL_CONSTRAINTS } from "./CART_WHEEL_CONSTRAINTS";
import type { ICartBody } from "./ICartBody";
import type { ICartTerms } from "./ICartTerms";
import { addCartTerms } from "./addCartTerms";

/**
 * The rows that keep a body between its wheels. A body as wide as the hubs leave it
 * room needs none.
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
    ...((Object.values(room) as number[]).some((factor) => factor < 0)
      ? [
          {
            terms: room,
            minimum: 0,
            reason: "The body lies between the wheels' hubs.",
          },
        ]
      : []),
    ...body.constraints,
  ];
}

type Row = IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>;
