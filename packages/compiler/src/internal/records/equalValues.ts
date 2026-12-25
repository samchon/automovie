/**
 * Walk two plain values together up to the first difference. Numbers are equal to
 * the last bit, except that every `NaN` is one. A field that is absent differs from
 * one that is undefined. A part that is the same object is equal.
 */
export function equalValues(before: unknown, after: unknown): boolean {
  if (Object.is(before, after)) return true;
  if (
    before === null ||
    after === null ||
    typeof before !== "object" ||
    typeof after !== "object"
  )
    return false;
  if (Array.isArray(before))
    return Array.isArray(after) &&
    equalLists(before, after);
  if (before instanceof Map)
    return after instanceof Map && equalMaps(before, after);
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
    && names.every((name) => Object.hasOwn(right, name) && equalValues(left[name], right[name]));
}

function equalMaps(
  before: ReadonlyMap<unknown, unknown>,
  after: ReadonlyMap<unknown, unknown>,
): boolean {
  if (before.size !== after.size) return false;
  const left = before.entries();
  const right = after.entries();
  for (;;) {
    const a = left.next();
    const b = right.next();
    if (a.done || b.done) return a.done === b.done;
    if (!equalValues(a.value[0], b.value[0]) || !equalValues(a.value[1], b.value[1]))
      return false;
  }
}

function equalLists(
  before: readonly unknown[],
  after: readonly unknown[],
): boolean {
  if (before.length !== after.length) return false;
  for (let i: number = 0; i < before.length; ++i) {
    if (!equalValues(before[i], after[i])) return false;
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
