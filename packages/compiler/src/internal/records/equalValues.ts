import type { IAutoMovieCompilerJobRequest } from "../../session";
import { comparePairs } from "./comparePairs";
import { equalBinaries } from "./equalBinaries";

type Debit = IAutoMovieCompilerJobRequest.ITrial["debit"];
type Same = (left: unknown, right: unknown) => boolean;

/**
 * Walk two plain values together up to the first difference. Numbers are equal to
 * the last bit, except that every `NaN` is one. A field that is absent differs from
 * one that is undefined. Frozen exports also preserve repeated references.
 *
 * @param aliases Require the same objects to repeat at the same paths.
 */
export function equalValues(before: unknown, after: unknown, aliases?: boolean, debit?: Debit): boolean {
  debit?.("operations");
  if (Object.is(before, after)) return true;
  const matched: ReturnType<typeof comparePairs> | undefined = aliases ? undefined : comparePairs();
  const forward: Map<object, object> | undefined = aliases ? new Map() : undefined;
  const reverse: Map<object, object> | undefined = aliases ? new Map() : undefined;
  const common: object[] | undefined = aliases ? [] : undefined;
  let replacements: number = 0;
  if (!same(before, after)) return false;
  // Compare the contents of a common object only if the answer could
  // actually be kept. A different scalar often follows a large list.
  // A new outer wrapper alone cannot also be one of its own children.
  if (common && replacements > 1)
    for (const item of common)
      if (!compare(item, item, same, debit)) return false;
  return true;

  function same(left: unknown, right: unknown): boolean {
    debit?.("operations");
    debit?.("traversed", 16);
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

function compare(
  before: object,
  after: object,
  same: Same,
  debit: Debit | undefined,
): boolean {
  if (Array.isArray(before))
    return Array.isArray(after) &&
    equalLists(before, after, same);
  if (before instanceof Map)
    return after instanceof Map && equalMaps(before, after, same);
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
  return names.length === count
    && names.every((name) => Object.hasOwn(right, name) && same(left[name], right[name]));
}

function equalMaps(
  before: ReadonlyMap<unknown, unknown>,
  after: ReadonlyMap<unknown, unknown>,
  same: Same,
): boolean {
  if (before.size !== after.size) return false;
  const left = before.entries();
  const right = after.entries();
  for (;;) {
    const a = left.next();
    const b = right.next();
    if (a.done || b.done) return a.done === b.done;
    if (!same(a.value[0], b.value[0]) || !same(a.value[1], b.value[1]))
      return false;
  }
}

function equalLists(
  before: readonly unknown[],
  after: readonly unknown[],
  same: Same,
): boolean {
  const length: number = before.length;
  if (length !== after.length) return false;
  for (let i: number = 0; i < length; ++i) {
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
