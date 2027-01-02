import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { comparePairs } from "./comparePairs";
import { equalBinaries } from "./equalBinaries";

type Debit = IAutoMovieWorkObserver["debit"];
type Same = (left: unknown, right: unknown) => boolean;

/** Pay for both reads before evaluating either argument of the comparison. */
function chargePair(debit: Debit | undefined): void {
  debit?.("operations");
  debit?.("traversed", 16);
}

/**
 * Walk two plain values together up to the first difference. Numbers are equal to
 * the last bit, except that every `NaN` is one. A field that is absent differs from
 * one that is undefined. Frozen exports also preserve repeated references.
 *
 * @param aliases Require the same objects to repeat at the same paths.
 * @param shared Optional index for a settled subtree of the detached answer.
 *   Its edges must remain fixed for the lifetime of the index.
 */
export function equalValues(
  before: unknown,
  after: unknown,
  aliases?: boolean,
  debit?: Debit,
  shared?: { readonly root: object; members?: WeakSet<object> },
): boolean {
  debit?.("operations");
  if (Object.is(before, after)) return true;
  const matched: ReturnType<typeof comparePairs> | undefined = aliases ? undefined : comparePairs();
  const forward: Map<object, object> | undefined = aliases ? new Map() : undefined;
  const reverse: Map<object, object> | undefined = aliases ? new Map() : undefined;
  const common: object[] | undefined = aliases ? [] : undefined;
  let replacements: number = 0;
  chargePair(debit);
  if (!same(before, after)) return false;
  // Compare the contents of a common object only if the answer could
  // actually be kept. A different scalar often follows a large list.
  // A new outer wrapper alone cannot also be one of its own children.
  if (common && replacements > 1) {
    let fixed: WeakSet<object> | undefined;
    for (const item of common) {
      if (item === shared?.root) {
        shared.members ??= descendants(item, debit);
        fixed = shared.members;
      } else if (!compare(item, item, same, debit)) return false;
    }
    // Every path inside an identical subtree pairs an object with itself.
    // An outside path that splits or joins such an alias conflicts in either
    // direction. Check after visiting all the other common branches.
    if (fixed)
      for (const [left, right] of forward!) {
        debit?.("operations");
        debit?.("traversed", 16);
        if (left !== right && (fixed.has(left) || fixed.has(right))) return false;
      }
  }
  return true;

  function same(left: unknown, right: unknown): boolean {
    if (Object.is(left, right) && (!aliases || left === null || typeof left !== "object")) return true;
    if (
      !left ||
      !right ||
      typeof left !== "object" ||
      typeof right !== "object"
    )
      return false;
    // A frozen answer is lent directly. Even a common subtree can contain
    // a child that is also reachable through another, changed path.
    if (forward && reverse) {
      if (forward.has(left)) return forward.get(left) === right;
      if (reverse.has(right)) return false;
      forward.set(left, right);
      reverse.set(right, left);
      if (left === right) {
        if (!ArrayBuffer.isView(left) && !(left instanceof ArrayBuffer)) common!.push(left);
        return true;
      }
      if ((Object.getPrototypeOf(left) === null) !== (Object.getPrototypeOf(right) === null))
        return false;
      ++replacements;
      return compare(left, right, same, debit);
    }
    return matched!(left, right, () => compare(left, right, same, debit));
  }
}

/** Follow exactly the edges used in alias comparison. Publish only a complete walk. */
function descendants(root: object, debit: Debit | undefined): WeakSet<object> {
  const members = new WeakSet<object>([root]);
  const pending = [root];
  const visit = (value: unknown): boolean => {
    if (value !== null && typeof value === "object" && !members.has(value)) {
      members.add(value);
      if (!ArrayBuffer.isView(value) && !(value instanceof ArrayBuffer)) pending.push(value);
    }
    return true;
  };
  while (pending.length) {
    const item = pending.pop()!;
    compare(item, item, visit, debit);
  }
  return members;
}

function compare(
  before: object,
  after: object,
  same: Same,
  debit: Debit | undefined,
): boolean {
  if (Array.isArray(before))
    return Array.isArray(after) &&
    equalLists(before, after, same, debit);
  if (before instanceof Map)
    return after instanceof Map && equalMaps(before, after, same, debit);
  if (ArrayBuffer.isView(before) || before instanceof ArrayBuffer)
    return (ArrayBuffer.isView(after) ||
      after instanceof ArrayBuffer) &&
      equalBinaries(before, after, debit);
  if (
    Array.isArray(after) ||
    after instanceof Map ||
    ArrayBuffer.isView(after) ||
    after instanceof ArrayBuffer
  )
    return false;
  const left: Record<string, unknown> = before as Record<string, unknown>;
  const right: Record<string, unknown> = after as Record<string, unknown>;
  const names: string[] = Object.keys(left);
  const count: number = Object.keys(right).length;
  debit?.("operations", names.length + count);
  if (names.length !== count) return false;
  for (const name of names) {
    if (!Object.hasOwn(right, name)) return false;
    chargePair(debit);
    if (!same(left[name], right[name])) return false;
  }
  return true;
}

function equalMaps(
  before: ReadonlyMap<unknown, unknown>,
  after: ReadonlyMap<unknown, unknown>,
  same: Same,
  debit: Debit | undefined,
): boolean {
  const size = before.size;
  if (size !== after.size) return false;
  const left = before.entries();
  const right = after.entries();
  for (let i = 0; i < size; ++i) {
    // Advancing both iterators reads the values together with the keys.
    chargePair(debit);
    chargePair(debit);
    const a = left.next();
    const b = right.next();
    if (a.done || b.done || !same(a.value[0], b.value[0])) return false;
    if (!same(a.value[1], b.value[1])) return false;
  }
  return true;
}

function equalLists(
  before: readonly unknown[],
  after: readonly unknown[],
  same: Same,
  debit: Debit | undefined,
): boolean {
  const length: number = before.length;
  if (length !== after.length) return false;
  for (let i: number = 0; i < length; ++i) {
    chargePair(debit);
    const part: unknown = before[i];
    if (!same(part, after[i])) return false;
    if (
      part === undefined &&
      Object.hasOwn(before, i) !== Object.hasOwn(after, i)
    )
      return false;
  }
  return true;
}
