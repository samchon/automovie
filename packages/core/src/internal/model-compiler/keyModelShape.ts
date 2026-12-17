/**
 * The text that two equal shapes share and no two different ones do. `JSON`
 * alone would give negative zero and non-finite numbers the text of others.
 *
 * @param shape Plain data.
 * @param name Gives what stands for a value in the text, such as the number of an
 *   object that is compared by identity.
 */
export function keyModelShape(
  shape: object,
  name: (value: unknown) => unknown = (value: unknown): unknown => value,
): string {
  return JSON.stringify(shape, (_: string, value: unknown): unknown =>
    typeof value === "number" && (!Number.isFinite(value) || Object.is(value, -0))
      ? { number: Object.is(value, -0) ? "-0" : String(value) }
      : name(value),
  );
}
