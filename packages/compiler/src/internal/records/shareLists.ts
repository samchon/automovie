import type { IKept } from "./IKept";
import type { IStore } from "./IStore";
import { LONG_LIST } from "./LONG_LIST";
import { equalBinaries } from "./equalBinaries";
import { readView } from "./inputs/readView";
import { storageOf } from "./storageOf";

/**
 * Find independently charged lists and buffers that can replace fresh data at the same path.
 *
 * A buffer is shared only by one view that shows all of it, or by itself. It stays writable, so
 * `lendAnswer` has to copy it for whoever reads the answer from outside. A list is frozen and holds
 * numbers alone.
 *
 * @returns What the last answer holds for each fresh object that equals it.
 */
export function shareLists(
  store: IStore,
  before: unknown,
  after: unknown,
  findings: object,
): ReadonlyMap<object, object> | undefined {
  if (before === after || before === null || typeof before !== "object" ||
      after === null || typeof after !== "object" || store.kept.has(after))
    return undefined;
  const held = store.kept.get(before);
  if (!held) return undefined;
  const trial = store.activeTrial;
  let candidates: Set<object> | undefined;
  for (const [item, bytes] of storageOf(store.charges, held.owners, undefined, undefined, trial))
    if (bytes > LONG_LIST && store.charges.has(item) &&
        (item instanceof ArrayBuffer || (Array.isArray(item) && bytes === item.length * 8 &&
          typeof Object.getOwnPropertyDescriptor(item, 0)?.value === "number" && Object.isFrozen(item))))
      (candidates ??= new Set()).add(item);
  if (!candidates) return undefined;

  const matches: Map<object, object> = new Map();
  /** Lists of the last answer that already stand for a fresh one. */
  const taken: Set<object> = new Set();
  const visited: Set<object> = new Set();
  // Two different retained roots can reach the same child table. Protect
  // all aliases, but descend into that table only once for this answer.
  let inspected: Set<object> | undefined;
  const unpaired: object[] = [];
  /** Buffers of the last answer that already stand for a fresh one. */
  const claimed: Set<object> = new Set();
  /** Each buffer that the new answer names, with the one object that shows it, or `null` for several. */
  const shown: Map<object, object | null> = new Map();
  if (!visit(before, after) || matches.size === 0) return undefined;
  // A finding can name the old list as well as a fresh equal list.
  // Only the value side can offer a substitution.
  if (!visit(undefined, findings)) return undefined;
  // New paths and map entries can expose an alias, but cannot establish
  // a path match. Walk these only when there is storage to substitute.
  for (const child of unpaired)
    if (!visit(undefined, child)) return undefined;
  // A caller can also return the earlier list itself at a different path.
  // Substituting it for a distinct copy would then join two children.
  for (const old of taken) if (visited.has(old)) return undefined;
  // The same holds for a buffer. One that several views show would also
  // be held twice when only one of them moves to the old storage.
  for (const [next, old] of matches)
    if (isBinary(next) && isBinary(old)) {
      const nextInfo: IBinary | null = describeBinary(next);
      const oldInfo: IBinary | null = describeBinary(old);
      if (nextInfo === null || oldInfo === null ||
          shown.get(nextInfo.buffer) !== next || (next !== old && shown.has(oldInfo.buffer)))
        matches.delete(next);
    }
  return matches.size === 0 ? undefined : matches;

  function visit(old: unknown, next: unknown): boolean {
    if (next === null || typeof next !== "object") return true;
    if (visited.has(next)) return true;
    visited.add(next);
    const known: IKept | undefined = store.kept.get(next);
    if (known) {
      // Whatever it holds of storage is among its owners, and none of that is fresh.
      inspected ??= new Set();
      for (const [owner] of storageOf(store.charges, known.owners, inspected, undefined, trial)) {
        visited.add(owner);
        if (isBinary(owner)) shown.set(owner, null);
        if (candidates!.delete(owner) && candidates!.size === 0) return false;
      }
      return true;
    }
    if (isBinary(next)) return visitBinary(old, next);
    if (candidates!.delete(next) && candidates!.size === 0) return false;
    if (next instanceof Map) {
      for (const [key, value] of next) {
        trial?.debit("operations", 2);
        trial?.debit("traversed", 16);
        if (key !== null && typeof key === "object") unpaired.push(key);
        if (value !== null && typeof value === "object") unpaired.push(value);
      }
      return true;
    }
    if (Array.isArray(next) && Array.isArray(old) && candidates!.has(old) &&
        !store.charges.has(next) && !taken.has(old)) {
      if (equalNumbers(old, next, store.activeTrial)) {
        matches.set(next, old);
        taken.add(old);
        return true;
      }
      // When this was the only possible saving, let the ordinary owner
      // walk the changed list. There are no other aliases to protect.
      if (candidates!.size === 1 && matches.size === 0) return false;
    }
    // The store measured this part before, with no list or buffer of a charge of its own inside.
    if (store.verifiedPlain.get(next)) return true;
    const parent: object | undefined = old !== null && typeof old === "object" &&
      !(old instanceof Map) && !ArrayBuffer.isView(old) &&
      Array.isArray(old) === Array.isArray(next) ? old : undefined;
    for (const key of Reflect.ownKeys(next)) {
      trial?.debit("operations");
      trial?.debit("traversed", 8);
      const field: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(next, key);
      if (!field || !("value" in field)) return false;
      if (field.value === null || typeof field.value !== "object") continue;
      const prior: PropertyDescriptor | undefined = parent && Object.getOwnPropertyDescriptor(parent, key);
      if (prior?.value === null || typeof prior?.value !== "object" || field.value instanceof Map)
        unpaired.push(field.value);
      else if (!visit(prior.value, field.value)) return false;
    }
    return true;
  }

  function visitBinary(old: unknown, next: ArrayBuffer | ArrayBufferView): boolean {
    const nextInfo: IBinary | null = describeBinary(next);
    if (nextInfo === null) return true;
    const fresh: ArrayBufferLike = nextInfo.buffer;
    shown.set(fresh, shown.has(fresh) ? null : next);
    if (!isBinary(old)) return true;
    const oldInfo: IBinary | null = describeBinary(old);
    if (oldInfo === null) return true;
    const buffer: ArrayBufferLike = oldInfo.buffer;
    if (!candidates!.has(buffer) || claimed.has(buffer)) return true;
    // Another answer already holds the bytes of a fresh view that are charged.
    if (old !== next && store.charges.has(fresh)) return true;
    // The lengths come first, because a view of a buffer that was given away cannot be asked.
    if (fresh.byteLength === buffer.byteLength && oldInfo.whole && nextInfo.whole &&
        (old === next || equalBinaries(old, next, store.activeTrial?.debit.bind(store.activeTrial)))) {
      matches.set(next, old);
      claimed.add(buffer);
      return true;
    }
    return candidates!.size > 1 || matches.size > 0;
  }
}

/** A dense list of numbers cannot contain a mutable descendant or an alias. */
function equalNumbers(before: readonly unknown[], after: readonly unknown[], trial: IStore["activeTrial"]): boolean {
  if (before.length !== after.length ||
      Object.getPrototypeOf(before) !== Array.prototype || Object.getPrototypeOf(after) !== Array.prototype)
    return false;
  const leftKeys = Reflect.ownKeys(before).length;
  trial?.debit("operations", leftKeys);
  if (leftKeys !== before.length + 1) return false;
  const rightKeys = Reflect.ownKeys(after).length;
  trial?.debit("operations", rightKeys);
  if (rightKeys !== after.length + 1) return false;
  for (let i: number = 0; i < after.length; ++i) {
    trial?.debit("operations");
    trial?.debit("traversed", 16);
    // The store owns the earlier list and froze its data slots. Only the
    // fresh one can still hide an accessor or a slot that does not enumerate.
    const left: unknown = before[i];
    const right: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(after, i);
    if (typeof left !== "number" || !right?.enumerable || !Object.is(left, right.value)) return false;
  }
  return true;
}

function isBinary(value: unknown): value is ArrayBuffer | ArrayBufferView {
  return ArrayBuffer.isView(value) || value instanceof ArrayBuffer;
}

/** Read the intrinsic buffer and whole-view status of a binary, ignoring shadowed properties. */
function describeBinary(value: ArrayBuffer | ArrayBufferView): IBinary | null {
  if (!ArrayBuffer.isView(value))
    return { buffer: value, whole: true };
  try {
    const view = readView(value);
    return {
      buffer: view.buffer,
      whole: view.buffer instanceof ArrayBuffer && view.byteLength === view.buffer.byteLength,
    };
  } catch {
    return null;
  }
}

interface IBinary {
  readonly buffer: ArrayBufferLike;
  readonly whole: boolean;
}
