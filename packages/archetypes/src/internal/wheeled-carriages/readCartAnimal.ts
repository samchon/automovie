import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { CART_ANIMAL_POINTS } from "./CART_ANIMAL_POINTS";
import type { ICartFigures } from "./ICartFigures";

/**
 * The sizes that a cart takes from the harness of the animal that draws it. One whose
 * site the animal does not have is left out.
 */
export function readCartAnimal(
  animal: AutoMovieArchetypeCart.IAnimal | undefined,
  draught: "harness" | "pole",
): ICartFigures {
  if (animal === undefined) return {};
  const read: Partial<Record<AutoMovieArchetypeCart.Dimension, number>> = {};
  for (const { dimension, sites, axis } of CART_ANIMAL_POINTS[draught]) {
    const site = sites
      .map((id) => animal.affordances.find((each) => each.id === id))
      .find((each) => each !== undefined);
    if (site !== undefined) read[dimension] = site.frame.translation[axis];
  }
  const withersHeight: number | undefined = animal.dimensions?.withersHeight;
  return draught === "harness" && withersHeight !== undefined
    ? { ...read, withersHeight }
    : read;
}
