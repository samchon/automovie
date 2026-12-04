import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";

/** Fits a drawn cart to its horse in place, the shape of `fitCartHarness`. */
export interface ICartHarnessFit {
  (draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCart.Dimension>): void;
}
