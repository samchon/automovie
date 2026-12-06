import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { emptyBox } from "./emptyBox";

describe("emptyBox", () => {
  test("inverts its bounds so it holds no point", () => {
    assert.deepEqual(emptyBox(), {
      min: { x: Infinity, y: Infinity, z: Infinity },
      max: { x: -Infinity, y: -Infinity, z: -Infinity },
    });
  });

  test("returns a fresh box each call", () => {
    assert.notEqual(emptyBox().min, emptyBox().min);
  });
});
