import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admit } from "./admit";

describe("admit", (): void => {
  test("accepts a tensor with any nonzero entry", (): void => {
    admit([
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, -1e-300],
    ]);
  });

  test("refuses an all-zero tensor", (): void => {
    assert.throws((): void =>
      admit([
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ]),
    );
  });
});
