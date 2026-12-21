import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IStore } from "./IStore";

export function createStore(props: AutoMovieCompiler.IProps): IStore {
  // MuJoCo da8449a12f4c src/user/user_api.cc:56–57.
  const capacity: number = props.capacity ?? 500 * (1 << 20);
  if (!Number.isSafeInteger(capacity) || capacity < 0)
    throw new RangeError("Expected a nonnegative byte capacity");
  return {
    capacity, observe: props.observe, handles: new WeakSet(), queries: new Map(),
    memos: new Map(), interned: new Map(), values: new WeakMap(), allocations: new Map(),
    bytes: 0, peak: 0, revision: 0, accessClock: 0, insertions: 0, enabled: true, sieveCount: 0,
  };
}
