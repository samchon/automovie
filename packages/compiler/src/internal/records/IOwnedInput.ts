import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

/** Owned canonical input with its measured byte footprint, buffer owners, and object set. */
export interface IOwnedInput {
  readonly key: IAutoMovieCompilerContentKey<unknown>;
  readonly bytes: number;

  /** Made for this input alone, so the record that keeps the input goes on with it. */
  readonly owners: Map<object, number>;

  /** `IStore.keptIds` when the input was walked. */
  readonly scanned: number;

  /** Owned plain/binary objects visited in `key.input` (used to detect newly-kept overlap in O(1)). */
  readonly objects: ReadonlySet<object>;

  /** True if any visited input container had an accessor (getter/setter) property. */
  readonly sawAccessor?: boolean;
}
