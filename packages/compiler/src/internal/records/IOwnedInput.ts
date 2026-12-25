import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

/** Owned canonical input with its measured byte footprint, buffer owners, and object set. */
export interface IOwnedInput {
  readonly key: IAutoMovieCompilerContentKey<unknown>;
  readonly bytes: number;
  readonly owners: ReadonlyMap<object, number>;

  /** Owned plain/binary objects visited in `key.input` (used to detect newly-kept overlap in O(1)). */
  readonly objects: ReadonlySet<object>;

  /** True if any visited input container had an accessor (getter/setter) property. */
  readonly sawAccessor?: boolean;
}
