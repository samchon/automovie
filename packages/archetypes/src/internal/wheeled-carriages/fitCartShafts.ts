import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { sum } from "../authored-measures/sum";
import type { ICartFigures } from "./ICartFigures";

type Dimension = AutoMovieArchetypeCart.Dimension;

/**
 * Shafts that reach from the single tree past a horse: their length or the room
 * behind the horse is given, and the other of the two follows.
 *
 * @param read The read shafts that the cart is offered with, where it has any.
 */
export function fitCartShafts(
  params: Pick<AutoMovieArchetypeCart.IParams, "shaft" | "shaftLength">,
  read: Readonly<Record<string, ICartFigures>> | null,
): Required<Pick<IAutoMovieModelOption<Dimension>, "laws">> &
  Pick<IAutoMovieModelOption<Dimension>, "choices"> {
  const buttock = quantity<Dimension>("buttockLength");
  return {
    laws:
      read !== null || params.shaftLength !== undefined
        ? { clearance: difference(quantity<Dimension>("shaftLength"), buttock) }
        : { shaftLength: sum(buttock, quantity<Dimension>("clearance")) },
    ...(read === null && params.shaft === undefined
      ? {}
      : {
          choices: {
            shaft: {
              value: params.shaft,
              options: Object.fromEntries(
                Object.entries(read ?? {}).map(([name, figures]) => [name, { figures }]),
              ),
            },
          },
        }),
  };
}
