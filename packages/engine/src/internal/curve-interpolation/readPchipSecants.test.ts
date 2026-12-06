import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPchipSecants } from "./readPchipSecants";

describe("readPchipSecants", () => {
  test("divides each value step by its width", () => {
    assert.deepEqual(readPchipSecants([1, 2], [0, 2, 8]), [2, 3]);
  });
});
