import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IRoot } from "./IRoot";

/**
 * Exact structural and source-location equality check between an incoming
 * declaration and an existing clean `IRoot` snapshot.
 *
 * Returns `true` only when `snapshotRoot` is guaranteed to produce an identical
 * `IRoot` with zero errors and zero soft findings — preserving `-0` vs `+0`,
 * binary view constructors and visible bytes, map keys/values, and every
 * separated source `location`. On any mismatch, cycle, non-scalar map key,
 * detached buffer, or non-plain object, returns `false` so `stage` falls back
 * to `snapshotRoot` for full validation and diagnostics.
 */
export function matchesRoot(
  existing: IRoot,
  candidate: IAutoMovieDeclaration,
): boolean {
  if (
    !existing.clean ||
    existing.node.type !== candidate.type ||
    existing.node.id !== candidate.id
  )
    return false;
  const active: Set<object> = new Set();
  const { locations } = existing;

  function match(raw: unknown, saved: unknown, depth: number): boolean {
    if (raw === null || typeof raw !== "object") return Object.is(raw, saved);
    if (saved === null || typeof saved !== "object") return false;
    if (raw instanceof ArrayBuffer || saved instanceof ArrayBuffer) {
      if (!(raw instanceof ArrayBuffer && saved instanceof ArrayBuffer))
        return false;
      try {
        return sameBytes(new Uint8Array(raw), new Uint8Array(saved));
      } catch {
        return false;
      }
    }
    if (ArrayBuffer.isView(raw) || ArrayBuffer.isView(saved)) {
      if (
        !ArrayBuffer.isView(raw) ||
        !ArrayBuffer.isView(saved) ||
        raw.constructor !== saved.constructor
      )
        return false;
      try {
        if (raw.byteLength !== saved.byteLength) return false;
        return sameBytes(
          new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength),
          new Uint8Array(saved.buffer, saved.byteOffset, saved.byteLength),
        );
      } catch {
        return false;
      }
    }
    if (active.has(raw)) return false;
    active.add(raw);
    try {
      if (raw instanceof Map || saved instanceof Map) {
        if (!(raw instanceof Map && saved instanceof Map) || raw.size !== saved.size)
          return false;
        for (const [key, value] of raw) {
          // Non-scalar keys (including path arrays) and -0 fall back to `snapshotRoot`
          // for exact comparability, duplicate-path, and signed-zero validation.
          if (
            (key !== null && typeof key === "object") ||
            typeof key === "function" ||
            typeof key === "symbol" ||
            Object.is(key, -0)
          )
            return false;
          if (!saved.has(key)) return false;
          if (!match(value, saved.get(key), depth + 1)) return false;
        }
        return true;
      }
      if (Array.isArray(raw) || Array.isArray(saved)) {
        if (!Array.isArray(raw) || !Array.isArray(saved) || raw.length !== saved.length)
          return false;
        for (let i: number = 0; i < raw.length; ++i) {
          const hasRaw: boolean = Object.hasOwn(raw, i);
          if (hasRaw !== Object.hasOwn(saved, i)) return false;
          if (hasRaw && !match(raw[i], saved[i], depth + 1)) return false;
        }
        return true;
      }
      const proto: unknown = Object.getPrototypeOf(raw);
      if (proto !== null && proto !== Object.prototype) return false;
      const rawRec = raw as Readonly<Record<string, unknown>>;
      const savedRec = saved as Readonly<Record<string, unknown>>;
      const savedLoc: IAutoMovieCompilerLocation | undefined = locations.get(saved);
      const rawLoc: unknown = rawRec.location;
      const located: boolean =
        rawLoc !== null &&
        typeof rawLoc === "object" &&
        "file" in rawLoc &&
        "line" in rawLoc &&
        "column" in rawLoc;
      if (savedLoc !== undefined) {
        if (!located) return false;
        const loc = rawLoc as IAutoMovieCompilerLocation;
        if (
          loc.file !== savedLoc.file ||
          loc.line !== savedLoc.line ||
          loc.column !== savedLoc.column
        )
          return false;
      } else if (Object.hasOwn(rawRec, "location")) {
        if (located || (depth === 0 && rawLoc !== undefined)) return false;
      }
      const skipLocation: boolean =
        located || rawLoc === undefined || depth === 0;
      const rawKeys: readonly string[] = Object.keys(rawRec);
      const savedKeys: readonly string[] = Object.keys(savedRec);
      let expectedCount: number = rawKeys.length;
      if (skipLocation && Object.hasOwn(rawRec, "location")) --expectedCount;
      if (expectedCount !== savedKeys.length) return false;
      for (let i: number = 0; i < rawKeys.length; ++i) {
        const key: string = rawKeys[i]!;
        if (key === "location" && skipLocation) continue;
        if (!Object.hasOwn(savedRec, key)) return false;
        if (!match(rawRec[key], savedRec[key], depth + 1)) return false;
      }
      return true;
    } finally {
      active.delete(raw);
    }
  }

  return match(candidate, existing.node.data, 0);
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  for (let i: number = 0; i < a.byteLength; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}
