/**
 * Say where something stands in a value, as `, at /options/observer`. Empty when it is
 * the value itself.
 */
export function placeInPlainContent(root: unknown, target: unknown): string {
  const seen: Set<object> = new Set();
  function find(value: unknown, place: string): string | null {
    if (value === target) return place;
    if (
      typeof value !== "object" ||
      value === null ||
      ArrayBuffer.isView(value) ||
      seen.has(value)
    )
      return null;
    seen.add(value);
    const entries: Iterable<readonly [unknown, unknown]> = value instanceof Map
      ? value
      : Object.entries(value);
    for (const [name, item] of entries) {
      const found: string | null = find(item, `${place}/${String(name)}`);
      if (found !== null) return found;
    }
    return null;
  }
  const place: string = find(root, "") ?? "";
  return place === "" ? "" : `, at ${place}`;
}
