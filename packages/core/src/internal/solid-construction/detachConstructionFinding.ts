import type { IAutoMovieGeometryError } from "@automovie/interface";

/**
 * Geometry evidence can include an input with executable surface callbacks.
 * Keep opaque callbacks borrowed while detaching the surrounding data and
 * preserving cycles. A structured clone of an executable input would throw.
 */
export function detachConstructionFinding(
  finding: IAutoMovieGeometryError,
): IAutoMovieGeometryError {
  const seen: Map<object, unknown> = new Map();
  function copy(value: unknown): unknown {
    if (value === null || typeof value !== "object") return value;
    if (seen.has(value)) return seen.get(value);
    if (value instanceof Map) {
      const map: Map<unknown, unknown> = new Map();
      seen.set(value, map);
      for (const [key, entry] of value) map.set(copy(key), copy(entry));
      return map;
    }
    if (value instanceof Set) {
      const set: Set<unknown> = new Set();
      seen.set(value, set);
      for (const entry of value) set.add(copy(entry));
      return set;
    }
    if (
      ArrayBuffer.isView(value) ||
      value instanceof ArrayBuffer ||
      value instanceof Date
    )
      return structuredClone(value);
    const target: object = Array.isArray(value)
      ? new Array<unknown>(value.length)
      : {};
    seen.set(value, target);
    for (const key of Object.keys(value)) {
      const descriptor: PropertyDescriptor = Object.getOwnPropertyDescriptor(
        value,
        key,
      )!;
      if ("value" in descriptor) descriptor.value = copy(descriptor.value);
      Object.defineProperty(target, key, descriptor);
    }
    return target;
  }
  return {
    ...finding,
    value: copy(finding.value),
    ...(finding.location === undefined ? {} : { location: structuredClone(finding.location) }),
  };
}
