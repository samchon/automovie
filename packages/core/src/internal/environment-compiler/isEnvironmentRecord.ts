/** Whether a value is a plain record, which is compared by what it holds. */
export function isEnvironmentRecord(
  value: object,
): value is Readonly<Record<string, unknown>> {
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
