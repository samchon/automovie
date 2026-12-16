import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";

/** One successful car admission with the selected model and tyre overlaid. */
export interface ICarDraw {
  /** Primitive inputs owned by the view, including any fixed dimensions. */
  readonly fields: Pick<AutoMovieArchetypeCar.IParams, keyof AutoMovieArchetypeCar.IParams>;
  /** Seed for producer and axis streams. */
  readonly seed: number | undefined;
  /** Selected body layout. */
  readonly kind: AutoMovieArchetypeCar.Kind;
  /** Driver's side, signed along the X axis. */
  readonly side: number;
  /** Resolved SI dimensions and angular travel in declared units. */
  readonly d: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>;
  /** Dimension and catalogue provenance for publication. */
  readonly draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCar.Dimension>;
}
