import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";

/** The accepted table, with catalogue figures applied and provenance retained. */
export interface ITableDraw extends Readonly<Record<AutoMovieArchetypeTable.Dimension, number>> {
  /** Seed of this table's independent axis streams. */
  readonly seed: number | undefined;

  /** Authored scalar fields at this admission boundary. */
  readonly fields: Pick<AutoMovieArchetypeTable.IParams, "kind" | "size" | AutoMovieArchetypeTable.Dimension>;

  /** The selected support layout. */
  readonly kind: AutoMovieArchetypeTable.Kind;

  /** Selected size after the producer's seed policy, if the kind has sizes. */
  readonly size: AutoMovieArchetypeTable.Size | undefined;

  /** Dimensions supplied by the selected catalogue, excluded from band reuse. */
  readonly figures: Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>;

  /** The owner's sealed dimension and catalogue record for full publication. */
  readonly draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTable.Dimension>;
}
