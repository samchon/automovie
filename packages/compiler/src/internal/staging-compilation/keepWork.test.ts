import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { keepWork } from "./keepWork";

describe("Work that can go back", (): void => {
  test("lists and sets get back what they held, as often as it is asked", (): void => {
    const [list, set]: readonly [unknown[], Set<number>] = [["a", "b"], new Set([1, 2])];
    const restore = keepWork([list], [set]);
    for (const added of ["c", "d"]) {
      list.splice(0, 1, added);
      set.delete(1);
      set.add(3);
      restore();
      assert.deepEqual([list, [...set]], [["a", "b"], [1, 2]]);
    }
  });
});
