import type { IRead } from "./IRead";
import { pathKey } from "./pathKey";

/** Assign local ordinals to exact reads, in order of first occurrence. */
export function createReadTable(): {
  readonly reads: readonly IRead[];
  readonly index: (read: IRead) => number;
} {
  const reads: IRead[] = [];
  const keys: Map<string, number> = new Map();
  const known: WeakMap<IRead, number> = new WeakMap();
  function index(read: IRead): number {
    const previous: number | undefined = known.get(read);
    if (previous !== undefined) return previous;
    const key: string = JSON.stringify([
      read.collection, read.root, read.id, pathKey(read.path), read.mode, read.digest,
    ]);
    let ordinal: number | undefined = keys.get(key);
    if (ordinal === undefined) {
      ordinal = reads.length;
      keys.set(key, ordinal);
      reads.push(read);
    }
    known.set(read, ordinal);
    return ordinal;
  }
  return { reads, index };
}
