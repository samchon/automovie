import type { IAutoMovieVector3 } from "../geometry";
import type { IAutoMovieGarmentWearer } from "../human";

/** Neutral geometry supplied independently of a model generator. */
export interface IAutoMovieDressingSurface extends Omit<
  IAutoMovieGarmentWearer,
  "accepts"
> {
  readonly type: "surface";
  /**
   * Observed section centres in neutral wearer metres.
   *
   * Supply landmarks where the surface alone leaves a section ambiguous.
   * The compiler measures arcs on the selected surface at these centres.
   */
  readonly sections?: Readonly<Record<string, IAutoMovieVector3>>;
  /** Omit for the whole surface. Empty excludes every vertex. */
  readonly vertices?: readonly number[];
  readonly accepts?: never;
}
