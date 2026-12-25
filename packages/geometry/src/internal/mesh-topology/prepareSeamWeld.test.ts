import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareSeamWeld } from "./prepareSeamWeld";

describe("prepareSeamWeld", (): void => {
  test("numbers places in the order in which they come, and gives copies one number", (): void => {
    const numberOf = prepareSeamWeld(2);
    assert.deepEqual(
      [numberOf(0, 0, 0), numberOf(1, 0, 0), numberOf(-0, 1e-8, 0), numberOf(1 + 1e-8, 0, 0), numberOf(1.00001, 0, 0)],
      [0, 1, 0, 1, 2],
    );
  });

  test("keeps every number while the table grows", (): void => {
    const numberOf = prepareSeamWeld(1);
    const places: readonly number[] = Array.from({ length: 500 }, (_, index: number): number => index);
    const read = (): number[] => places.map((index) => numberOf(index % 10, Math.floor(index / 10), -index));
    assert.deepEqual(read(), places);
    assert.deepEqual(read(), places);
  });

  test("finds copies kilometres from the origin too", (): void => {
    const numberOf = prepareSeamWeld(4);
    assert.deepEqual([numberOf(5000, -7000, 1), numberOf(5000, -7000, 1), numberOf(5000, -7000, 2)], [0, 0, 1]);
  });
});
