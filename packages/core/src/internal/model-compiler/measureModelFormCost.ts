import type { IModelForm } from "./IModelForm";

/**
 * Count a form's deterministic geometric payload for bounded cache accounting.
 *
 * This is not process memory usage and says nothing about a JavaScript object's
 * layout. It adapts the policy of MuJoCo `da8449a12f4ced1b41fbb8418b863ef437037957`,
 * whose `mjCMesh::CacheMesh` (`src/user/user_mesh.cc`) passes an estimated
 * semantic mesh payload size in bytes to `mjCCache::Insert`
 * (`src/user/user_cache.cc`), estimating each geometric array as its element
 * count times `sizeof(element type)`. Here the unit is one deterministic
 * geometric payload byte: every numeric leaf is one binary64 value
 * (`Float64Array.BYTES_PER_ELEMENT`), and a numeric typed array contributes its
 * length times `BYTES_PER_ELEMENT`. This makes the unit the same byte unit as
 * `MODEL_FORM_CACHE_COST_CAPACITY` (`kGlobalCacheSize` in `src/user/user_api.cc`)
 * without measuring engine-specific object layout.
 *
 * Booleans, strings, object keys, null and undefined are control or schema
 * metadata and cost zero. The solid-index list `loose` and the motion-beam
 * `stem` control record are also control/schema metadata outside geometric
 * accounting. Those fields still belong to a form's content cache key when
 * they affect behavior, so two forms that differ only in such a flag never
 * share an entry. Function-valued form capabilities are not traversed here:
 * every input they capture is in the form's measured payload or content key,
 * and they retain no computed result. A nested compilation context is omitted
 * because its retained geometric payload is represented by the nested model,
 * contacts and bodies; counting the context's back-reference to the shared
 * form cache would charge every other entry to this one.
 *
 * BigInt, Symbol and function values inside measured payload are outside the
 * admitted numeric payload and throw rather than being silently miscounted.
 * A repeated object contributes zero after its first visit, so shared geometry
 * and cycles are not charged twice.
 */
export function measureModelFormCost(form: IModelForm): number {
  const seen: Set<object> = new Set();
  let cost: number =
    measure(form.solids, seen) +
    measure(form.drawn, seen) +
    measure(form.run, seen) +
    measure(form.radius, seen) +
    measure(form.growth, seen);
  if (form.nested !== null)
    cost +=
      measure(form.nested.model, seen) +
      measure(form.nested.contacts, seen) +
      measure(form.nested.bodies, seen);
  return cost;
}

function measure(value: unknown, seen: Set<object>): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return Float64Array.BYTES_PER_ELEMENT;
  if (typeof value === "boolean" || typeof value === "string") return 0;
  if (
    typeof value === "bigint" ||
    typeof value === "function" ||
    typeof value === "symbol"
  )
    throw new Error(`a model form payload cannot hold ${typeof value}`);
  if (seen.has(value)) return 0;
  seen.add(value);
  if (ArrayBuffer.isView(value)) {
    if (value instanceof DataView)
      throw new Error("a model form payload cannot hold a DataView");
    if (
      value instanceof BigInt64Array ||
      value instanceof BigUint64Array
    )
      throw new Error("a model form payload cannot hold bigint");
    return (
      (value as unknown as { readonly length: number }).length *
      (value as unknown as { readonly BYTES_PER_ELEMENT: number })
        .BYTES_PER_ELEMENT
    );
  }
  if (value instanceof ArrayBuffer)
    throw new Error("a model form payload cannot hold an ArrayBuffer");
  if (Array.isArray(value)) {
    let cost: number = 0;
    for (const entry of value) cost += measure(entry, seen);
    return cost;
  }
  if (value instanceof Map) {
    let cost: number = 0;
    for (const [key, entry] of value)
      cost += measure(key, seen) + measure(entry, seen);
    return cost;
  }
  if (value instanceof Set) {
    let cost: number = 0;
    for (const entry of value) cost += measure(entry, seen);
    return cost;
  }
  let cost: number = 0;
  for (const entry of Object.values(value)) cost += measure(entry, seen);
  return cost;
}
