import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { sum } from "../authored-measures/sum";
import type { ICartFigures } from "./ICartFigures";

type Dimension = AutoMovieArchetypeCart.Dimension;

/**
 * Shafts that reach from an animal's withers back past its buttock to the single tree:
 * their length or the room behind the animal is given, and the other of the two follows.
 *
 * @param read The read shafts that the cart is offered with, where it has any.
 */
export function fitCartShafts(
  params: Pick<
    AutoMovieArchetypeCart.IParams,
    "model" | "shaft" | "shaftLength" | "clearance"
  >,
  read: Readonly<Record<string, ICartFigures>> | null,
): Required<Pick<IAutoMovieModelOption<Dimension>, "laws">> &
  Pick<IAutoMovieModelOption<Dimension>, "choices"> {
  const animal = difference(
    quantity<Dimension>("withersAhead"),
    quantity<Dimension>("buttockAhead"),
  );
  return {
    laws:
      read !== null
        ? params.model === undefined && params.clearance !== undefined
          ? {}
          : { clearance: difference(quantity<Dimension>("shaftLength"), animal) }
        : params.shaftLength !== undefined
          ? { clearance: difference(quantity<Dimension>("shaftLength"), animal) }
          : { shaftLength: sum(animal, quantity<Dimension>("clearance")) },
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
