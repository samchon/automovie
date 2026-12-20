import type { IAutoMovieGarmentWearer } from "../human";

/** Neutral geometry supplied independently of a model generator. */
export interface IAutoMovieDressingSurface extends Omit<IAutoMovieGarmentWearer, "accepts"> {
  readonly type: "surface";
  /** Omit for the whole surface. Empty excludes every vertex. */
  readonly vertices?: readonly number[];
  readonly accepts?: never;
}
