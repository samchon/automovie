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

  test("joins copies one binary32 step apart at any size, also across the border of a cell, and none farther apart", (): void => {
    const step: number = 2 ** -23;
    // With one as the largest coordinate a cell is 2^-15 wide, and this place lies on the border of two.
    const border: number = 0.5 + 2 ** -16;
    for (const size of [2 ** -20, 1, 2 ** 12]) {
      const numberOf = prepareSeamWeld(4);
      const read = (x: number, y: number, z: number): number => numberOf(size * x, size * y, size * z);
      assert.deepEqual([read(1, 0, 0), read(1 + step, 0, 0), read(1 + 2 * step, 0, 0)], [0, 0, 1], `${size}`);
      assert.deepEqual(
        [0, step / 2, -step / 2, 2 * step, -2 * step].map((by) => read(border - by, by - border, border - by)),
        [2, 2, 2, 3, 4],
        `${size}`,
      );
    }
  });
});
