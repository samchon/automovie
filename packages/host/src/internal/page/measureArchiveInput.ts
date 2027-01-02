import { types } from "node:util";

/** Measure the JSON wire form of a bounded request without materializing it.
 * Resolved requests are parsed JSON. Never evaluate a getter or toJSON twice.
 */
export function measureArchiveInput(input: object, maximum: number): {
  bytes: number;
  units: number;
} {
  let bytes = 0;
  let units = 0;
  const active = new Set<object>();
  visit(input);
  return { bytes, units };

  function add(length: number, encoded = length): void {
    units += length;
    bytes += encoded;
    if (bytes > maximum) throw new RangeError("The archive input exceeds the child allowance.");
  }

  function quoted(value: string): void {
    add(2);
    for (let i = 0; i < value.length; ++i) {
      const code = value.codePointAt(i)!;
      if (code > 0xffff) {
        add(2, 4);
        ++i;
      } else if (code === 34 || code === 92 || code === 8 || code === 9 ||
                 code === 10 || code === 12 || code === 13) add(2);
      else if (code < 32 || (code >= 0xd800 && code <= 0xdfff)) add(6);
      else add(1, code < 128 ? 1 : code < 2048 ? 2 : 3);
    }
  }

  function visit(value: unknown): void {
    if (typeof value === "string") return quoted(value);
    if (value === null || typeof value === "boolean" || typeof value === "number")
      return add(JSON.stringify(value).length);
    if (typeof value !== "object" || types.isProxy(value) || active.has(value))
      throw new TypeError("Expected a plain JSON archive request.");
    const hook = Object.getOwnPropertyDescriptor(value, "toJSON");
    if (hook && (!("value" in hook) || typeof hook.value === "function"))
      throw new TypeError("Expected a plain JSON archive request.");
    const array = Array.isArray(value);
    const prototype = Object.getPrototypeOf(value);
    if (!array && prototype !== null && prototype !== Object.prototype)
      throw new TypeError("Expected a plain JSON archive request.");
    active.add(value);
    add(2);
    let count = 0;
    for (const key in value) {
      if (!Object.hasOwn(value, key)) continue;
      const property = Object.getOwnPropertyDescriptor(value, key)!;
      if (!("value" in property) || (array && key !== String(count)))
        throw new TypeError("Expected a plain JSON archive request.");
      if (!array && property.value === undefined) continue;
      if (count++) add(1);
      if (!array) {
        quoted(key);
        add(1);
      }
      visit(property.value);
    }
    if (array && value.length !== count) throw new TypeError("Expected a dense JSON array.");
    active.delete(value);
  }
}
