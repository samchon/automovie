import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IShotObjects } from "./IShotObjects";
import { prepareObjectRows } from "./prepareObjectRows";

describe("prepareObjectRows", (): void => {
  test("projects each animated key once and maps every consumer to its slots", (): void => {
    const projected: (readonly number[])[] = [];
    const reader = (): (number[] | undefined)[] => [];
    const objects: IShotObjects = {
      keys: ["a", "b", "c", "d"],
      project: (places: readonly number[]) => {
        projected.push([...places]);
        return reader;
      },
    };
    const rows = prepareObjectRows(objects, [
      ["b", "x", "d"],
      ["d", "a"],
    ]);
    // "b" and "d" open places 1 and 3, the shared "d" reuses slot 1, "a" opens place 0.
    assert.deepEqual(projected, [[1, 3, 0]]);
    assert.deepEqual(rows.slots, [
      [0, -1, 1],
      [1, 2],
    ]);
    assert.equal(rows.read, reader);
  });
});
