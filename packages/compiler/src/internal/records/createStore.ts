import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IStore } from "./IStore";

/** Make the empty store of a session. */
export function createStore(props: AutoMovieCompiler.IProps): IStore {
  const capacity: number = props.capacity ?? Infinity;
  if (
    capacity < 0 ||
    (capacity !== Infinity &&
    !Number.isSafeInteger(capacity))
  )
    throw new RangeError("Expected a nonnegative byte capacity");
  return {
    capacity,
    ...(props.observe && { observe: props.observe }),
    queries: new Map(),
    handles: new WeakSet(),
    records: new Map(),
    beside: new Map(),
    kept: new WeakMap(),
    charges: new Map(),
    bytes: 0,
    peak: 0,
    stamps: 0,
    requests: 0,
    queued: 0,
  };
}
