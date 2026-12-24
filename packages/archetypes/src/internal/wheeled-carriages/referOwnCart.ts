import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_PART_REFERENCE } from "./CART_PART_REFERENCE";
import { CART_REFERENCE } from "./CART_REFERENCE";
import type { ICartFigures } from "./ICartFigures";

/** The sizes that an author's carrier has by its parts where none is stated. */
export function referOwnCart(
  carrier: AutoMovieArchetypeCart.Traits,
  hooded: boolean,
): ICartFigures {
  if (carrier.body === "cabin") return CART_REFERENCE.carriage;
  const { wheels, front, pole, shafts, stay, bodies, dash, back, hood, hook } =
    CART_PART_REFERENCE;
  const bench: boolean = carrier.body === "bench";
  const { footRoom, ...floor } = bodies[carrier.body];
  return {
    ...wheels,
    ...floor,
    ...(footRoom === undefined || carrier.axles === 2 ? {} : { footRoom }),
    ...(carrier.body === "chest" && carrier.hook === true ? hook : {}),
    ...(bench && carrier.dash === true ? dash : {}),
    ...(bench && carrier.back === true ? back : {}),
    ...(bench && hooded ? hood : {}),
    ...(carrier.axles === 2
      ? { ...pole, ...front }
      : carrier.draught === "pole"
        ? pole
        : { ...shafts, ...(carrier.draught === "harness" ? stay : {}) }),
  };
}
