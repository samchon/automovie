import { fields } from "./fields";

/**
 * Structural equality of the plain records a base and a site are made of:
 * numbers by `Object.is`, arrays and typed arrays element by element, records
 * key by key; any other value, a function among them, only as itself.
 */
export function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (
    typeof a !== "object" ||
    typeof b !== "object" ||
    a === null ||
    b === null ||
    Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)
  )
    return false;
  if (ArrayBuffer.isView(a)) {
    const x: ArrayLike<unknown> = a as unknown as ArrayLike<unknown>;
    const y: ArrayLike<unknown> = b as unknown as ArrayLike<unknown>;
    if (x.length !== y.length) return false;
    for (let i: number = 0; i < x.length; ++i)
      if (!Object.is(x[i], y[i])) return false;
    return true;
  }
  if (
    !Array.isArray(a) &&
    Object.getPrototypeOf(a) !== Object.prototype &&
    Object.getPrototypeOf(a) !== null
  )
    return false;
  const first: [string, unknown][] = fields(a);
  const second: [string, unknown][] = fields(b);
  return (
    first.length === second.length &&
    first.every(
      ([name, value]: [string, unknown], i: number): boolean =>
        name === second[i]![0] && same(value, second[i]![1]),
    )
  );
}
