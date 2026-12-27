import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelFit,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { CART_SIDES } from "./CART_SIDES";

/**
 * How deep the struts of `declareCartShafts` lie in what they join: each starts in a
 * corner of the body's floor and ends in the middle of its shaft.
 *
 * @param floor The body's part the struts start from.
 */
export function joinCartShafts(
  floor: string,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelFit, AutoMovieArchetypeCart.Dimension>[] {
  return CART_SIDES.map(({ side }) => ({
    parts: [floor, `strut-${side}`, `shaft-${side}`],
    depth: scaled(
      0.5,
      quantity<AutoMovieArchetypeCart.Dimension>("shaftDiameter"),
    ),
  }));
}
