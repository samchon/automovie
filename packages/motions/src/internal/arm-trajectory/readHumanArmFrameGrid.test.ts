import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readHumanArmFrameGrid } from "./readHumanArmFrameGrid";

describe("readHumanArmFrameGrid", () => {
  test("steps a thirtieth of a second from the start and ends at the end exactly", () => {
    assert.deepStrictEqual(readHumanArmFrameGrid(1, 1.1), [1, 1 + 1 * (1 / 30), 1 + 2 * (1 / 30), 1.1]);
  });

  test("drops a step that would land within a nanosecond of the end", () => {
    assert.deepStrictEqual(readHumanArmFrameGrid(0, 2 / 30), [0, 1 / 30, 2 / 30]);
  });

  test("keeps both ends of a span shorter than a step", () => {
    assert.deepStrictEqual(readHumanArmFrameGrid(0.5, 0.51), [0.5, 0.51]);
  });
});
