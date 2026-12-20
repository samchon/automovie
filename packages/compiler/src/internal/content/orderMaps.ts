import { compareKeys } from "./compareKeys";

/** Rebuild unordered maps and their containing paths, preserving buffer owners. */
export function orderMaps<Value>(value: Value): Value {
  function visit(item: unknown): unknown {
    if (!item || typeof item !== "object" || ArrayBuffer.isView(item) || item instanceof ArrayBuffer)
      return item;
    if (item instanceof Map) {
      const map: Map<unknown, unknown> = new Map();
      for (const key of [...item.keys()].sort(compareKeys)) map.set(key, visit(item.get(key)));
      return map;
    }
    if (Array.isArray(item)) return item.map(visit);
    const source: Record<string, unknown> = item as Record<string, unknown>;
    let target: Record<string, unknown> = source;
    for (const name of Object.keys(source)) {
      const next: unknown = visit(source[name]);
      if (Object.is(next, source[name])) continue;
      if (target === source) target = { ...source };
      target[name] = next;
    }
    return target;
  }
  return visit(value) as Value;
}
