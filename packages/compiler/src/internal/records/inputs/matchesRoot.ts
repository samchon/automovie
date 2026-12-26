import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IRoot } from "./IRoot";
import { isMap } from "./isMap";
import { isPlainShape } from "./isPlainShape";
import { isSet } from "./isSet";
import { sameBinary } from "./sameBinary";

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
  const { locations } = existing;
  /**
   * What each object was found equal to, or `null` while it is compared. An object that stands at
   * several places is compared once, as `snapshotRoot` copies it once. One mismatch ends the whole
   * comparison, so an object that is still open when it comes again contains itself.
   */
  const met: Map<object, object | null> = new Map();

  function match(raw: unknown, saved: unknown, isTop: boolean): boolean {
    if (raw === null || typeof raw !== "object") return Object.is(raw, saved);
    if (saved === null || typeof saved !== "object") return false;
    const known: object | null | undefined = met.get(raw);
    if (known === null) return false;
    if (known === saved) return true;
    met.set(raw, null);
    if (!isSame(raw, saved, isTop)) return false;
    met.set(raw, saved);
    return true;
  }

  function isSame(raw: object, saved: object, isTop: boolean): boolean {
    // Nearly every pair is two lists or two records, so their shape is asked once for all brands.
    if (!isPlainShape(raw) || !isPlainShape(saved)) {
      const binary: boolean | null = sameBinary(raw, saved);
      if (binary !== null) return binary;
      if (isMap(raw) || isMap(saved)) return isSameMap(raw, saved);
      if (isSet(raw)) return false;
    }
    if (Array.isArray(raw) || Array.isArray(saved)) {
      if (!Array.isArray(raw) || !Array.isArray(saved) || raw.length !== saved.length)
        return false;
      for (let i: number = 0; i < raw.length; ++i) {
        const hasRaw: boolean = Object.hasOwn(raw, i);
        if (hasRaw !== Object.hasOwn(saved, i)) return false;
        if (hasRaw && !match(raw[i], saved[i], false)) return false;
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
      if (located || (isTop && rawLoc !== undefined)) return false;
    }
    const skipLocation: boolean = located || rawLoc === undefined || isTop;
    const rawKeys: readonly string[] = Object.keys(rawRec);
    let expectedCount: number = rawKeys.length;
    if (skipLocation && Object.hasOwn(rawRec, "location")) --expectedCount;
    if (expectedCount !== Object.keys(savedRec).length) return false;
    return rawKeys.every((key) =>
      (key === "location" && skipLocation) ||
      (Object.hasOwn(savedRec, key) && match(rawRec[key], savedRec[key], false)));
  }

  function isSameMap(raw: object, saved: object): boolean {
    if (!isMap(raw) || !isMap(saved) || existing.reorderedMap) return false;
    const [itRaw, itSaved] = [ENTRIES.call(raw), ENTRIES.call(saved)];
    for (;;) {
      const [nextRaw, nextSaved] = [itRaw.next(), itSaved.next()];
      if (nextRaw.done || nextSaved.done) return nextRaw.done === nextSaved.done;
      const [rawKey, rawValue] = nextRaw.value;
      const [savedKey, savedValue] = nextSaved.value;
      // Non-scalar keys (including path arrays) and -0 fall back to `snapshotRoot`
      // for exact comparability, duplicate-path, and signed-zero validation.
      if (
        (rawKey !== null && typeof rawKey === "object") ||
        typeof rawKey === "function" ||
        typeof rawKey === "symbol" ||
        Object.is(rawKey, -0)
      )
        return false;
      if (!Object.is(rawKey, savedKey) || !match(rawValue, savedValue, false)) return false;
    }
  }

  return match(candidate, existing.node.data, true);
}

const ENTRIES: (this: Map<unknown, unknown>) => IterableIterator<[unknown, unknown]> = Map.prototype.entries;
