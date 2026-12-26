import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { quantity } from "../authored-measures/quantity";
import { TIMBER_DRESS } from "../vehicle-detail/TIMBER_DRESS";
import type { ICartForm } from "./ICartForm";
import type { ICartGear } from "./ICartGear";

/** A pole that grows thinner to its tip, of a stated length. */
export function drawCartPole(length: ICartGear.Measure): NonNullable<ICartForm["drawings"]> {
  const thick = quantity<AutoMovieArchetypeCart.Dimension>("poleDiameter");
  return () => [{
    part: "pole",
    form: TIMBER_DRESS.pole<AutoMovieArchetypeCart.Dimension>({ size: { x: thick, y: length, z: thick } }),
  }];
}
