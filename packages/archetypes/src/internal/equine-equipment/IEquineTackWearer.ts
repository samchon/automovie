import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";

/** The animal that a piece of tack is laid on, and what every piece is made of. */
export interface IEquineTackWearer
  extends Pick<AutoMovieArchetypeEquine.IWornTack, "saddleBehind"> {
  /** Height at the withers, metres. */
  withersHeight: number;

  /** Its head and the bars of its limbs. */
  body: Readonly<Pick<AutoMovieArchetypeQuadrupedBody.IBody, "head" | "bones">>;

  /** Every tack size, the author's own or the stock one. */
  fit: AutoMovieArchetypeEquine.IFittings;

  /** Every tack colour, the author's own or the stock one. */
  colors: Readonly<Record<AutoMovieArchetypeEquine.Colored, string>>;
}
