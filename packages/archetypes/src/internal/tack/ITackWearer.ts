import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";

/** The animal that a piece of tack is laid on, and what every piece is made of. */
export interface ITackWearer extends Pick<
  AutoMovieArchetypeEquid.IWornTack,
  "saddleBehind"
> {
  /** Height at the withers, metres. */
  withersHeight: number;

  /** Its head, neck and the bars of its limbs. */
  body: Readonly<Pick<AutoMovieArchetypeQuadrupedBody.IBody, "head" | "neck" | "bones">>;

  /** Every tack size, the author's own or the stock one. */
  fit: AutoMovieArchetypeEquid.IFittings;

  /** Every tack colour, the author's own or the stock one. */
  colors: Readonly<Record<AutoMovieArchetypeEquid.Colored, string>>;
}
