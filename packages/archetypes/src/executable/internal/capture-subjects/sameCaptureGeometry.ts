import type { IAutoMovieModelPart } from "@automovie/interface";

/**
 * A scene and a pose are detached reads of one publication. Only transforms
 * may move while the capture keeps the scene's rigid collision assembly.
 */
export function sameCaptureGeometry(
  rest: readonly IAutoMovieModelPart[],
  posed: readonly IAutoMovieModelPart[],
): boolean {
  return rest.length === posed.length && rest.every((part, i) =>
    part.id === posed[i]!.id && sameValue(part.geometry, posed[i]!.geometry),
  );
}

/** Compare the plain records and arrays in a geometry without serializing them. */
function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null ||
    Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
    if (a.byteLength !== b.byteLength) return false;
    const left = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    const right = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
    for (let i = 0; i < left.length; i++)
      if (left[i] !== right[i]) return false;
    return true;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++)
      if (!sameValue(a[i], b[i])) return false;
    return true;
  }
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) =>
    Object.hasOwn(b, key) && sameValue(Reflect.get(a, key), Reflect.get(b, key)),
  );
}
