import type { IAutoMovieGarmentPanel } from "./IAutoMovieGarmentPanel";

/** A cut can be stored and sewn independently of its support. */
export interface IAutoMovieGarmentPattern {
  /** @minItems 1 */
  readonly panels: readonly IAutoMovieGarmentPanel[];
}
