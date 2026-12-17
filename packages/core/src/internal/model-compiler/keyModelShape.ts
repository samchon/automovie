/**
 * The text that two equal shapes share and no two different ones do. `JSON`
 * alone would give negative zero and non-finite numbers the text of others.
 */
export function keyModelShape(shape: object): string {
  return JSON.stringify(shape, (_: string, value: unknown): unknown =>
    typeof value === "number" && (!Number.isFinite(value) || Object.is(value, -0))
      ? { number: Object.is(value, -0) ? "-0" : String(value) }
      : value,
  );
}
