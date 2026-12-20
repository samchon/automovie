import type { IAutoMovieTransition } from "../cinematics";
import type { IAutoMovieFilmLayer } from "./IAutoMovieFilmLayer";

/** Each side has its own trim, rate, pose, exposure and source clock. */
export interface IAutoMovieFilmBlend {
  readonly type: "blend";
  readonly kind: IAutoMovieTransition["kind"];
  readonly outgoing: IAutoMovieFilmLayer;
  readonly incoming: IAutoMovieFilmLayer;
  /** Linear picture weights resolved by the compiler, in layer order. */
  readonly weights: readonly [outgoing: number, incoming: number];
}
