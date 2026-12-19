import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";

/**
 * The equid a piece of tack is fitted to. Its places on the barrel are
 * anchors on the trunk, such as `placeEquineBack`.
 */
export interface IEquineTackProps {
  /** The equid's decided dimensions. */
  d: Readonly<Record<AutoMovieArchetypeEquine.Dimension, number>>;

  /** The equid's proportions. */
  body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>;
}
