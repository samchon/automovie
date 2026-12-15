import type { AutoMovieArchetypeCart } from "../../vehicles/land/AutoMovieArchetypeCart";
import type { ICartFigures } from "./ICartFigures";

/** The read model a cart's construction draws first, with its recorded figures. */
export interface ICartConstructionModel {
  name: AutoMovieArchetypeCart.Model | undefined;
  figures: ICartFigures;
}
