import assert from "node:assert/strict";

/**
 * Assert what `assert.deepEqual` asserts of stored data, for arrays of millions of numbers.
 *
 * A difference is told by its path and two values, where the general assertion would print both
 * arrays. The data has no cycle.
 *
 * @param label Path of the value, which a difference is told by.
 */
export function assertSameData(
  actual: unknown,
  expected: unknown,
  label: string,
): void {
  if (Object.is(actual, expected)) return;
  if (!isObject(actual) || !isObject(expected))
    assert.fail(`${label}: ${String(actual)} is not ${String(expected)}`);
  assert.ok(Object.getPrototypeOf(actual) === Object.getPrototypeOf(expected), `${label} has another type`);
  if (isRow(actual) && isRow(expected)) {
    assert.equal(actual.length, expected.length, `${label}.length`);
    for (let i: number = 0; i < expected.length; ++i)
      if (!Object.is(actual[i], expected[i]))
        assertSameData(actual[i], expected[i], `${label}[${i}]`);
    return;
  }
  if (actual instanceof Map || actual instanceof Set) {
    assert.deepEqual(actual, expected, label);
    return;
  }
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), `${label} keys`);
  for (const key of Object.keys(expected))
    assertSameData(actual[key], expected[key], `${label}.${key}`);
}

function isObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null;
}

function isRow(value: object): value is ArrayLike<unknown> {
  return Array.isArray(value) || (ArrayBuffer.isView(value) && !(value instanceof DataView));
}
