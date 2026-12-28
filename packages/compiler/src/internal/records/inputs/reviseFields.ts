import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { comparePairs } from "../comparePairs";
import { equalBinaries } from "../equalBinaries";
import type { IField } from "./IField";
import type { IMember } from "./IMember";

/**
 * Give each field its object, keeping the previous version's `IField` identity
 * when structural content is equal, and deferring SHA-256 digest computation
 * until a reader actually asks for `field.digest`.
 *
 * Both `previous.data` and `data` are canonical snapshots created by `snapshotRoot`,
 * so structural equality uses local-realm prototypes directly with zero brand-getter throws.
 *
 * @param equal What was compared so far. An object may stand in several fields, and a declaration
 *   around this one takes its verdict from here instead of going into it again.
 */
export function reviseFields(
  previous: IMember | undefined,
  data: Readonly<Record<string, unknown>>,
  equal: ReturnType<typeof comparePairs>,
): ReadonlyMap<string, IField> {
  const fields: Map<string, IField> = new Map();
  let kept: number = 0;
  for (const [name, value] of Object.entries(data)) {
    const prior: IField | undefined = previous?.fields.get(name);
    if (
      prior !== undefined &&
      Object.hasOwn(previous!.data, name) &&
      sameCanonicalValue(previous!.data[name], value, equal)
    ) {
      fields.set(name, prior);
      ++kept;
      continue;
    }
    let digest: string | undefined;
    fields.set(name, {
      get digest(): string {
        if (digest === undefined) digest = Plain.digestPlainContent(value);
        return digest;
      },
    });
  }
  if (previous !== undefined)
    equal(
      previous.data,
      data,
      () => kept === fields.size && kept === previous.fields.size,
    );
  return fields;
}

function sameCanonicalValue(
  a: unknown,
  b: unknown,
  equal: ReturnType<typeof comparePairs>,
): boolean {
  if (Object.is(a, b)) return true;
  if (
    a === null ||
    b === null ||
    typeof a !== "object" ||
    typeof b !== "object"
  )
    return false;
  return equal(a, b, () => isSameCanonical(a, b, equal));
}

function isSameCanonical(
  a: object,
  b: object,
  equal: ReturnType<typeof comparePairs>,
): boolean {
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    for (let i: number = 0; i < a.length; ++i) {
      const hasA: boolean = Object.hasOwn(a, i);
      if (hasA !== Object.hasOwn(b, i)) return false;
      if (hasA && !sameCanonicalValue(a[i], b[i], equal)) return false;
    }
    return true;
  }
  if (
    ArrayBuffer.isView(a) ||
    ArrayBuffer.isView(b) ||
    a instanceof ArrayBuffer ||
    b instanceof ArrayBuffer
  ) {
    if (
      !(ArrayBuffer.isView(a) || a instanceof ArrayBuffer) ||
      !(ArrayBuffer.isView(b) || b instanceof ArrayBuffer)
    )
      return false;
    return equalBinaries(a, b);
  }
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map) || !(b instanceof Map) || a.size !== b.size)
      return false;
    const itA = a.entries();
    const itB = b.entries();
    for (;;) {
      const one = itA.next();
      const two = itB.next();
      if (one.done || two.done) return one.done === two.done;
      if (
        !sameCanonicalValue(one.value[0], two.value[0], equal) ||
        !sameCanonicalValue(one.value[1], two.value[1], equal)
      )
        return false;
    }
  }
  const keysA: readonly string[] = Object.keys(a);
  if (keysA.length !== Object.keys(b).length) return false;
  const recA = a as Readonly<Record<string, unknown>>;
  const recB = b as Readonly<Record<string, unknown>>;
  return keysA.every(
    (key) => Object.hasOwn(recB, key) && sameCanonicalValue(recA[key], recB[key], equal),
  );
}
