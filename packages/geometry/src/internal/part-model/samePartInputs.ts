import type { IAutoMoviePartUse } from "@automovie/interface";

/** Compare local use inputs before attaching either child to the parent. */
export function samePartInputs(
  left: IAutoMoviePartUse | undefined,
  right: IAutoMoviePartUse | undefined,
): boolean {
  if (!left || !right) return false;
  if (left === right) return true;
  const seen: Map<object, Set<object>> = new Map();
  return same(left, right);

  function same(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a) && Array.isArray(b) && a.length !== b.length) return false;
    if (a instanceof ArrayBuffer || b instanceof ArrayBuffer)
      return a instanceof ArrayBuffer && b instanceof ArrayBuffer &&
        same(new Uint8Array(a), new Uint8Array(b));
    if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
      if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) ||
          a.constructor !== b.constructor || a.byteLength !== b.byteLength) return false;
      const first: Uint8Array = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
      const second: Uint8Array = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
      return first.every((byte, index) => byte === second[index]);
    }
    const matches: Set<object> | undefined = seen.get(a);
    if (matches?.has(b)) return true;
    if (matches) matches.add(b);
    else seen.set(a, new Set([b]));
    const keys: string[] = Object.keys(a);
    if (keys.length !== Object.keys(b).length) return false;
    for (const key of keys)
      if (!Object.hasOwn(b, key) || !same(Reflect.get(a, key), Reflect.get(b, key))) return false;
    return true;
  }
}
