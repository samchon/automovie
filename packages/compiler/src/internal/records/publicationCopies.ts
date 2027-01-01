import type { IAutoMovieCompilerJobRequest } from "../../session";
import { copiedBuffers } from "./copiedBuffers";
import { bufferByteLength } from "./inputs/bufferByteLength";
import { collectionKind } from "./inputs/collectionKind";
import { releaseAll } from "./releaseAll";
import { setOwnProperty } from "./setOwnProperty";

/**
 * Reserve what a detached finding graph takes before it is copied.
 *
 * Snapshot accessor-bearing graphs once, retaining their buffer identities until reservation.
 */
export function publicationCopies(trial: IAutoMovieCompilerJobRequest.ITrial) {
  const releases: (() => void)[] = [];
  return {
    trial,
    clone<T extends object>(value: T): T {
      trial.debit("operations");
      let accessors = false;
      let before = measure(value, trial, () => {
        accessors = true;
      });
      using temporary = accessors ? {
        releases: [] as (() => void)[],
        [Symbol.dispose]() { releaseAll(this.releases); },
      } : undefined;
      const source = temporary ? materialize(value, trial, temporary.releases) : value;
      if (accessors) before = measure(source, trial);
      trial.debit("operations", before.payload);
      trial.debit("traversed", before.payload);
      const size = 8 * before.slots + before.payload;
      trial.checkpoint?.("copying a finding", size);
      const release = trial.reserve(size);
      let result: T;
      try {
        result = structuredClone(source) as T;
      } catch (error) {
        release();
        throw error;
      }
      releases.push(release);
      return result;
    },
    [Symbol.dispose](): void {
      releaseAll(releases);
    },
  };
}

/** Count the visible slots and the distinct buffer bytes of a graph. */
function measure(
  item: object,
  trial: IAutoMovieCompilerJobRequest.ITrial,
  onAccessor?: () => void,
): { readonly slots: number; readonly payload: number } {
  let slots = 0;
  let payload = 0;
  const buffers = copiedBuffers(item, trial, (count) => {
    slots = count;
  }, onAccessor);
  for (const buffer of buffers) payload += bufferByteLength(buffer, "ordinary")!;
  return { slots, payload };
}

function materialize(item: object, trial: IAutoMovieCompilerJobRequest.ITrial, scratch: (() => void)[]): object {
  function reserve(slots: number): void {
    trial.debit("operations", slots);
    trial.checkpoint?.("reading a finding", slots * 8);
    scratch.push(trial.reserve(slots * 8));
  }
  const copies = new Map<object, object>();
  function capture(value: unknown): unknown {
    if (!value || typeof value !== "object" || ArrayBuffer.isView(value)) return value;
    const known = copies.get(value);
    if (known) return known;
    const kind = Array.isArray(value) ? null : collectionKind(value);
    if (kind === "buffer" || value instanceof Date || value instanceof RegExp ||
        value instanceof Error || value instanceof WeakMap || value instanceof WeakSet ||
        value instanceof Promise) return value;
    reserve(2);
    if (kind === "map") {
      const copy = new Map();
      copies.set(value, copy);
      for (const [key, member] of Map.prototype.entries.call(value)) {
        reserve(2);
        copy.set(capture(key), capture(member));
      }
      return copy;
    }
    if (kind === "set") {
      const copy = new Set();
      copies.set(value, copy);
      for (const member of Set.prototype.values.call(value)) {
        reserve(1);
        copy.add(capture(member));
      }
      return copy;
    }
    const list = Array.isArray(value);
    if (list) reserve(value.length);
    const copy = list ? new Array(value.length) : {};
    copies.set(value, copy);
    for (const name of Object.keys(value)) {
      // Dense array indices were reserved together before the allocation.
      if (!list || String(Number(name) >>> 0) !== name || Number(name) >= value.length) reserve(1);
      setOwnProperty(copy, name, capture(Reflect.get(value, name)));
    }
    return copy;
  }
  return capture(item) as object;
}
