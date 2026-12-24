// Use numeric indices and literal UTF-16 segments, including lone surrogates.
export function compareKeys(left: unknown, right: unknown): number {
  if (Object.is(left, right)) return 0;
  if (typeof left === "number" && typeof right === "number") {
    if (Number.isNaN(left)) return 1;
    if (Number.isNaN(right)) return -1;
    if (left === right) return Object.is(left, -0) ? -1 : 1;
    return left < right ? -1 : 1;
  }
  if (typeof left === "string" && typeof right === "string")
    return left < right ? -1 : 1;
  if (Array.isArray(left) && Array.isArray(right)) {
    for (let i: number = 0; i < Math.min(left.length, right.length); ++i) {
      const order: number = compareKeys(left[i], right[i]);
      if (order !== 0) return order;
    }
    return left.length - right.length;
  }
  if (typeof left !== typeof right) return typeof left < typeof right ? -1 : 1;
  if (typeof left === "boolean") return left ? 1 : -1;
  if (typeof left === "bigint" && typeof right === "bigint")
    return left < right ? -1 : 1;
  if (left === null || right === null) return left === null ? -1 : 1;
  throw new TypeError("Map keys must be identifiers, indices or paths");
}
