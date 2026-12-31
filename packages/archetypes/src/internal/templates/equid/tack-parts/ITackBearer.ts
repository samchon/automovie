import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import type { IQuadrupedFigure } from "../animal-parts/IQuadrupedFigure";
import type { IQuadrupedPartInput } from "../animal-parts/IQuadrupedPartInput";

/** The animal that a piece of tack is made to. */
export interface ITackBearer {
  readonly figure: IQuadrupedFigure;
  readonly body: IQuadrupedPartInput["body"];

  /** The tack's own sizes. */
  readonly fit: AutoMovieArchetypeEquid.IFittings;

  /** Its colors, `#rrggbb`. */
  readonly colors: Readonly<Record<AutoMovieArchetypeEquid.Colored, string>>;
}
