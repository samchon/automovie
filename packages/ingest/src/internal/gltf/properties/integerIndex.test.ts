import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { integerIndex } from "./integerIndex";

describe("integerIndex", (): void => {
  test("admits an omitted optional reference and any reference inside the inventory", (): void => {
    assert.doesNotThrow(() => integerIndex(undefined, 3, "node"));
    assert.doesNotThrow(() => integerIndex(0, 3, "node"));
    assert.doesNotThrow(() => integerIndex(2, 3, "node", true));
  });

  test("refuses an omitted required reference and any reference outside the inventory", (): void => {
    const refusal = { message: "node does not resolve inside its declared inventory." };
    assert.throws(() => integerIndex(undefined, 3, "node", true), refusal);
    for (const value of [3, -1, 0.5, "1", null]) assert.throws(() => integerIndex(value, 3, "node"), refusal);
  });
});
