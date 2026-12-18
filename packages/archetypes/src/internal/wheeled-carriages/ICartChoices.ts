import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** A carrier's kind and the catalogue choices that kind offers. */
export interface ICartChoices {
  /** Which carrier. */
  kind: AutoMovieArchetypeCart.Kind;

  /** The read model, where the kind has any. */
  model?: AutoMovieArchetypeCart.Model;

  /** A trolley's castors. */
  castor?: AutoMovieArchetypeCart.Castor;

  /** The shafts of a cart whose model offers several. */
  shaft?: AutoMovieArchetypeCart.Shaft;
}
