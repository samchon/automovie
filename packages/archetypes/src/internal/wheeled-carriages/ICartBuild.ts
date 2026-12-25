import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartFigures } from "./ICartFigures";
import type { ICartForm } from "./ICartForm";

/** A carrier's forms with the rows and laws that follow from the parts it has. */
export interface ICartBuild {
  forms: readonly ICartForm[];
  constraints: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[];
  laws?: NonNullable<IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>["laws"]>;

  /** What is read from the animal that draws it. */
  figures?: ICartFigures;

  /** The limits of what its parts leave open, in place of its kind's own. */
  limits?: NonNullable<IAutoMovieModelDraw<AutoMovieArchetypeCart.Dimension>["limits"]>;
}
