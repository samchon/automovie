/**
 * Lay plain data out again with its typed arrays in memory that threads share.
 *
 * A message copies every array once more for each thread that it goes to. One
 * in shared memory is copied here alone, and each thread then reads the same
 * bytes. What a message can carry but is neither an array nor a plain object
 * stays as it is, and what stands in several places is laid out once.
 *
 * @param laid Receives what this call lays out, by what it was.
 * @param common What an earlier call laid out and the threads already hold. It
 *   is taken from there, neither walked nor copied again.
 */
export function shareArrays(
  value: unknown,
  laid: Map<object, unknown> = new Map(),
  common?: ReadonlyMap<object, unknown>,
): unknown {
  return lay(value);

  function lay(one: unknown): unknown {
    if (typeof one !== "object" || one === null) return one;
    if (laid.has(one)) return laid.get(one);
    if (common?.has(one)) return common.get(one);
    if (ArrayBuffer.isView(one)) {
      const shared: unknown = isShared(one) ? one : share(one as ITypedArray);
      laid.set(one, shared);
      return shared;
    }
    if (Array.isArray(one)) {
      const list: unknown[] = new Array<unknown>(one.length);
      laid.set(one, list);
      for (let i: number = 0; i < one.length; ++i) list[i] = lay(one[i]);
      return list;
    }
    const prototype: unknown = Object.getPrototypeOf(one);
    if (prototype !== Object.prototype && prototype !== null) return one;
    const entries: Record<string, unknown> = {};
    laid.set(one, entries);
    for (const [key, item] of Object.entries(one)) entries[key] = lay(item);
    return entries;
  }
}

/** A message carries these by reference already, and a `DataView` as it is. */
function isShared(view: ArrayBufferView): boolean {
  return view.buffer instanceof SharedArrayBuffer || view instanceof DataView;
}

function share(array: ITypedArray): ITypedArray {
  const shared: ITypedArray = new array.constructor(
    new SharedArrayBuffer(array.byteLength),
  );
  shared.set(array);
  return shared;
}

interface ITypedArray extends ArrayBufferView {
  readonly constructor: new (buffer: SharedArrayBuffer) => ITypedArray;
  set(from: ITypedArray): void;
}
