import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { addRespondXpbdArticulation } from "./addRespondXpbdArticulation";

describe("addRespondXpbdArticulation", () => {
  test("adds two matrices entry by entry", () => {
    assert.deepEqual(
      addRespondXpbdArticulation(
        [
          [1, 2],
          [3, 4],
        ],
        [
          [0.5, -2],
          [1, 0],
        ],
      ),
      [
        [1.5, 0],
        [4, 4],
      ],
    );
  });
});
