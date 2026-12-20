import type { IAutoMovieCompilerResult } from "./IAutoMovieCompilerResult";

/** Prepare all requested tables together. A refusal publishes no new reader. */
export interface IAutoMovieCompilerPreparation<Product, Request, Reader, Kind extends string> {
  /** The compiler plans reads when an interval proof is unavailable. */
  prepare(product: Product, request: Request): IAutoMovieCompilerResult<Reader, Kind>;
}
