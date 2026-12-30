/**
 * Whether two plain declarations say the same in every field.
 *
 * The order of the fields does not count. Contents other than plain records and lists are the same
 * only as one object, so what cannot be compared here stays apart.
 */
export function sameContent(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  // An unset option is absent on a record. List positions, including empty ones, still count.
  const list = Array.isArray(a);
  if (list && a.length !== b.length) return false;
  const names = Object.keys(a).filter((name) => list || a[name] !== undefined);
  return names.length === Object.keys(b).filter((name) => list || b[name] !== undefined).length &&
    names.every((name) => Object.hasOwn(b, name) && sameContent(a[name], b[name]));
}

function isPlain(value: unknown): value is Readonly<Record<string, unknown>> {
  if (typeof value !== "object" || value === null) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === Array.prototype || prototype === null;
}
