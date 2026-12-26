/**
 * Whether a value is surely a list, or a record with a field, and no map, set or buffer.
 *
 * To ask a value for its brand means to call a getter of another type on it, which throws for
 * every list and record. Thrown errors cost far more than the rest of a comparison, and almost
 * all of a declaration is lists and records.
 *
 * A record without a field is not sure. A map under the prototype of a record looks like one.
 */
export function isPlainShape(value: object): boolean {
  if (Array.isArray(value)) return true;
  const prototype: unknown = Object.getPrototypeOf(value);
  return (prototype === Object.prototype || prototype === null) && Object.keys(value).length > 0;
}
