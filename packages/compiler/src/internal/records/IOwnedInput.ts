import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

/** Owned canonical input with its measured byte footprint and buffer owners. */
export interface IOwnedInput {
  readonly key: IAutoMovieCompilerContentKey<unknown>;
  readonly bytes: number;
  readonly owners: ReadonlyMap<object, number>;
}
