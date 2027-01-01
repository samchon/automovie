import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import { comparePairs } from "../comparePairs";
import type { IBrands } from "./IBrands";
import type { IRoot } from "./IRoot";
import type { InputKinds } from "./InputKinds";
import { inputKind } from "./inputKind";
import { isPlainShape } from "./isPlainShape";
import type { measureEdit } from "./measureEdit";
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
  brands?: IBrands,
  known: InputKinds = new WeakMap(),
  owner: IAutoMovieCompilerOwner = { type: candidate.type, id: candidate.id },
  meter?: ReturnType<typeof measureEdit>,
): boolean {
  if (
    !existing.clean ||
    existing.node.type !== owner.type ||
    existing.node.id !== owner.id
  )
    return false;
  const { locations } = existing;
  const met = comparePairs();

  function match(raw: unknown, saved: unknown, isTop: boolean): boolean {
    meter?.debit("operations");
    if (raw === null || typeof raw !== "object") return Object.is(raw, saved);
    if (saved === null || typeof saved !== "object") return false;
    return met(raw, saved, () => isSame(raw, saved, isTop));
  }

  function isSame(raw: object, saved: object, isTop: boolean): boolean {
    // The canonical side already tells which slot the incoming value must have.
    if (saved instanceof Map) return isSameMap(raw, saved);
    if (ArrayBuffer.isView(saved) || saved instanceof ArrayBuffer) {
      return sameBinary(raw, saved, brands, known, meter);
    }
    if (Array.isArray(raw) || Array.isArray(saved)) {
      if (
        !Array.isArray(raw) ||
        !Array.isArray(saved) ||
        raw.length !== saved.length
      )
        return false;
      for (let i: number = 0; i < raw.length; ++i) {
        const hasRaw: boolean = Object.hasOwn(raw, i);
        if (hasRaw !== Object.hasOwn(saved, i)) return false;
        if (hasRaw) {
          const field = Object.getOwnPropertyDescriptor(raw, i);
          if (!field || !("value" in field) || !match(field.value, saved[i], false)) return false;
        }
      }
      return true;
    }
    if (!isPlainShape(raw, brands, known)) return false;
    const proto: unknown = Object.getPrototypeOf(raw);
    if (proto !== null && proto !== Object.prototype) return false;
    const rawRec = raw as Readonly<Record<string, unknown>>;
    const savedRec = saved as Readonly<Record<string, unknown>>;
    const savedLoc: IAutoMovieCompilerLocation | undefined = locations.get(
      saved,
    );
    // A speculative comparison must not consume an accessor before the
    // snapshot reads it. A getter can return a different value on each read.
    const position = Object.getOwnPropertyDescriptor(rawRec, "location");
    if (position && !("value" in position)) return false;
    const rawLoc: unknown = position?.value;
    // A stored data field is distinct from a detached source position.
    const located: boolean =
      !Object.hasOwn(savedRec, "location") &&
      rawLoc !== null &&
      typeof rawLoc === "object" &&
      "file" in rawLoc &&
      "line" in rawLoc &&
      "column" in rawLoc;
    if (savedLoc !== undefined) {
      if (!located) return false;
      if (["file", "line", "column"].some((key) => {
        const field = Object.getOwnPropertyDescriptor(rawLoc, key);
        return !field || !("value" in field);
      })) return false;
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
    const order = existing.orders?.get(saved);
    if (order)
      for (let i = 0; i < rawKeys.length; ++i)
        if (order.get(rawKeys[i]!) !== i) return false;
    let expectedCount: number = rawKeys.length;
    if (skipLocation && Object.hasOwn(rawRec, "location")) --expectedCount;
    if (expectedCount !== Object.keys(savedRec).length) return false;
    for (const key of rawKeys) {
      if (key === "location" && skipLocation) continue;
      if (!Object.hasOwn(savedRec, key)) return false;
      if (isTop && (key === "id" || key === "type")) {
        if (!match(owner[key], savedRec[key], false)) return false;
        continue;
      }
      const field = Object.getOwnPropertyDescriptor(rawRec, key);
      if (!field || !("value" in field) || !match(field.value, savedRec[key], false)) return false;
    }
    return true;
  }

  function isSameMap(raw: object, saved: Map<unknown, unknown>): boolean {
    if (existing.reorderedMap) return false;
    if (inputKind(raw, brands, known) !== "map") return false;
    const [itRaw, itSaved] = [ENTRIES.call(raw as Map<unknown, unknown>), ENTRIES.call(saved)];
    for (;;) {
      const [nextRaw, nextSaved] = [itRaw.next(), itSaved.next()];
      if (nextRaw.done || nextSaved.done)
        return nextRaw.done ===
        nextSaved.done;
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
      if (!Object.is(rawKey, savedKey) || !match(rawValue, savedValue, false))
        return false;
    }
  }

  return match(candidate, existing.node.data, true);
}

const ENTRIES: (
  this: Map<unknown, unknown>,
) => IterableIterator<[unknown, unknown]> = Map.prototype.entries;
