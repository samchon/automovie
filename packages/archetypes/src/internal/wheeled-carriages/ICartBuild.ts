import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartForm } from "./ICartForm";

/** A carrier's forms with the rows and laws that follow from the parts it has. */
export interface ICartBuild {
  forms: readonly ICartForm[];
  constraints: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[];
  laws?: NonNullable<IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>["laws"]>;
}
