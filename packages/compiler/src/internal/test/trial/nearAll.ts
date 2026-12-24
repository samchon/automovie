import assert from "node:assert/strict";

import { near } from "./near";

/** Every number of a row is the expected one within a tolerance. */
export function nearAll(actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void {
  assert.equal(actual.length, expected.length, label);
  expected.forEach((value, index) => near(actual[index]!, value, tolerance, `${label}, number ${index}`));
}
