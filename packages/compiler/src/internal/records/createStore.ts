import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IStore } from "./IStore";

/**
 * What the answers of a session may take, 1 GiB, when its caller states nothing. The
 * default heap of a 64-bit engine holds 2 GiB or more. Half of that is left for the
 * request that runs, during which nothing is dropped, and for what the caller holds.
 * It decides how often an answer is made again, and never what it is.
 */
const CAPACITY: number = AutoMovieGeometryMath.pow(2, 30);

/** Make the empty store of a session. */
export function createStore(props: AutoMovieCompiler.IProps): IStore {
  const capacity: number = props.capacity ?? CAPACITY;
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
