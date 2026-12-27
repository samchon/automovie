import { comparePairs } from "./comparePairs";

/**
 * Walk two plain values together up to the first difference. Numbers are equal to
 * the last bit, except that every `NaN` is one. A field that is absent differs from
 * one that is undefined. Frozen exports also preserve repeated references.
 *
 * @param aliases Require the same objects to repeat at the same paths.
 */
export function equalValues(before: unknown, after: unknown, aliases = false): boolean {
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
      if (!compare(item, item, same)) return false;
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
      return compare(left, right, same);
    }
    return matched!(left, right, () => compare(left, right, same));
  }
}

function compare(
  before: object,
  after: object,
  same: typeof equalValues,
): boolean {
  if (Array.isArray(before))
    return Array.isArray(after) &&
    equalLists(before, after, same);
  if (before instanceof Map)
    return after instanceof Map && equalMaps(before, after, same);
  if (ArrayBuffer.isView(before) || before instanceof ArrayBuffer)
    return (ArrayBuffer.isView(after) ||
      after instanceof ArrayBuffer) &&
      equalBinaries(before, after);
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
  return names.length === Object.keys(right).length
    && names.every((name) => Object.hasOwn(right, name) && same(left[name], right[name]));
}

function equalMaps(
  before: ReadonlyMap<unknown, unknown>,
  after: ReadonlyMap<unknown, unknown>,
  same: typeof equalValues,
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
  same: typeof equalValues,
): boolean {
  if (before.length !== after.length) return false;
  for (let i: number = 0; i < before.length; ++i) {
    if (!same(before[i], after[i])) return false;
    if (
      before[i] === undefined &&
      Object.hasOwn(before, i) !== Object.hasOwn(after, i)
    )
      return false;
  }
  return true;
}

function equalBinaries(
  before: ArrayBuffer | ArrayBufferView,
  after: ArrayBuffer | ArrayBufferView,
): boolean {
  if (
    before.constructor !== after.constructor ||
    before.byteLength !== after.byteLength
  )
    return false;
  const left: ArrayLike<unknown> = elementsOf(before);
  const right: ArrayLike<unknown> = elementsOf(after);
  for (let i: number = 0; i < left.length; ++i)
    if (
    !Object.is(left[i], right[i])
  )
    return false;
  return true;
}

function elementsOf(value: ArrayBuffer | ArrayBufferView): ArrayLike<unknown> {
  if (!ArrayBuffer.isView(value)) return new Uint8Array(value);
  if (value instanceof DataView)
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  return value as ArrayBufferView & ArrayLike<unknown>;
}
