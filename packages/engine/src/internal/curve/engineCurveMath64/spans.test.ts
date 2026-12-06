import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { spans } from "./spans";

describe("spans", () => {
  test("closes the loop and offsets each handle by its span width", () => {
    const loop = spans(
      [
        [0, 0, 0],
        [1, 0, 0],
        [1, 1, 0],
      ],
      [
        [1, 0, 0],
        [0, 1, 0],
        [-1, -1, 0],
      ],
      [1, 2, 3],
    );
    assert.equal(loop.length, 3);
    assert.deepEqual(loop[0], [
      [0, 0, 0],
      [1, 0, 0],
      [1, -1, 0],
      [1, 0, 0],
    ]);
    assert.deepEqual(loop[1], [
      [1, 0, 0],
      [1, 2, 0],
      [3, 3, 0],
      [1, 1, 0],
    ]);
    // The last span returns to the first support with width 3.
    assert.deepEqual(loop[2], [
      [1, 1, 0],
      [-2, -2, 0],
      [-3, 0, 0],
      [0, 0, 0],
    ]);
  });
});
