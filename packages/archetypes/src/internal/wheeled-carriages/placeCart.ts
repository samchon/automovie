import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

type Measure = IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeCart.Dimension>;

/** A place in a carrier's own frame, metres, its front toward `+Z`. */
export function placeCart(
  x: Measure,
  y: Measure,
  z: Measure,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, AutoMovieArchetypeCart.Dimension> {
  return { part: null, offset: { x, y, z } };
}
