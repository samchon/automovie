import type { IStore } from "./IStore";
import { LONG_LIST } from "./LONG_LIST";

/** Find independently charged lists that can replace fresh data at the same path. */
export function shareLists(
  store: IStore,
  before: unknown,
  after: unknown,
  findings: object,
): ISharing | undefined {
  if (before === after || before === null || typeof before !== "object" ||
      after === null || typeof after !== "object" || store.kept.has(after))
    return undefined;
  const held = store.kept.get(before);
  if (!held) return undefined;
  let candidates: Set<object> | undefined;
  for (const [item, bytes] of held.owners)
    if (bytes > LONG_LIST && Array.isArray(item) && bytes === item.length * 8 &&
        typeof Object.getOwnPropertyDescriptor(item, 0)?.value === "number" &&
        store.charges.has(item) && Object.isFrozen(item))
      (candidates ??= new Set()).add(item);
  if (!candidates) return undefined;

  const matches: Map<object, object> = new Map();
  const immutable: Set<object> = new Set();
  const visited: Set<object> = new Set();
  const unpaired: object[] = [];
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
  for (const old of immutable) if (visited.has(old)) return undefined;
  return { matches, immutable };

  function visit(old: unknown, next: unknown): boolean {
    if (next === null || typeof next !== "object") return true;
    if (visited.has(next)) return true;
    visited.add(next);
    if (candidates!.delete(next) && candidates!.size === 0) return false;
    if (ArrayBuffer.isView(next) || next instanceof ArrayBuffer) return true;
    if (next instanceof Map) {
      for (const [key, value] of next) {
        if (key !== null && typeof key === "object") unpaired.push(key);
        if (value !== null && typeof value === "object") unpaired.push(value);
      }
      return true;
    }
    if (Array.isArray(next) && Array.isArray(old) && candidates!.has(old) &&
        !store.charges.has(next) && !immutable.has(old)) {
      if (equalNumbers(old, next)) {
        matches.set(next, old);
        immutable.add(old);
        return true;
      }
      // When this was the only possible saving, let the ordinary owner
      // walk the changed list. There are no other aliases to protect.
      if (candidates!.size === 1 && matches.size === 0) return false;
    }
    const parent: object | undefined = old !== null && typeof old === "object" &&
      !(old instanceof Map) && !ArrayBuffer.isView(old) &&
      Array.isArray(old) === Array.isArray(next) ? old : undefined;
    for (const key of Reflect.ownKeys(next)) {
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
}

/** A dense list of numbers cannot contain a mutable descendant or an alias. */
function equalNumbers(before: readonly unknown[], after: readonly unknown[]): boolean {
  if (before.length !== after.length ||
      Object.getPrototypeOf(before) !== Array.prototype || Object.getPrototypeOf(after) !== Array.prototype ||
      Reflect.ownKeys(before).length !== before.length + 1 || Reflect.ownKeys(after).length !== after.length + 1)
    return false;
  for (let i: number = 0; i < after.length; ++i) {
    const left: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(before, i);
    const right: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(after, i);
    if (!left?.enumerable || !right?.enumerable ||
        typeof left.value !== "number" || !Object.is(left.value, right.value)) return false;
  }
  return true;
}

interface ISharing {
  readonly matches: ReadonlyMap<object, object>;
  readonly immutable: ReadonlySet<object>;
}
