import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { addPositiveModulo } from "./addPositiveModulo";

describe("addPositiveModulo", () => {
  test("adds two wrapped values and wraps the sum", () => {
    assert.equal(addPositiveModulo(350, 20, 360), 10);
    assert.equal(addPositiveModulo(-10, -360, 360), 350);
  });

  test("wraps a sum that would overflow binary64", () => {
    // 2^1023 + 2^1023 = 2^1024 overflows; modulo 1.5·2^1023 it is 2^1022.
    assert.equal(addPositiveModulo(2 ** 1023, 2 ** 1023, 1.5 * 2 ** 1023), 2 ** 1022);
  });
});
