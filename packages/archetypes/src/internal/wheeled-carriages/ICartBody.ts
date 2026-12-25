import type {
  IAutoMovieModelConstraint,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { ICartForm } from "./ICartForm";
import type { ICartTerms } from "./ICartTerms";

/**
 * What stands on a carrier's axles, and the edge of it that the wheels, the pole and
 * the shafts have to pass.
 */
export interface ICartBody {
  /** Its parts and sites. */
  form: ICartForm;

  /** The part whose front corners shafts are strutted to. */
  floor: string;

  /** Half its width at its lower front edge. */
  half: ICartTerms;

  /** That edge ahead of the only or hind axle. */
  front: ICartTerms;

  /** That edge above the ground. */
  under: ICartTerms;

  /** The width of a bolster under it, metres. */
  bolster: IAutoMovieModelDeclaration.IBind<number, AutoMovieArchetypeCart.Dimension>;

  /** The parts a turned front wheel comes beside. */
  beside: readonly string[];

  /** The parts a raised pole comes under. */
  over: readonly string[];

  /** The rows that couple its own sizes. */
  constraints: readonly IAutoMovieModelConstraint<AutoMovieArchetypeCart.Dimension>[];
}
