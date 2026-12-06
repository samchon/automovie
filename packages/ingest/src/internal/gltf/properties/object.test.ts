import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { object } from "./object";

describe("object", (): void => {
  test("returns an authored record itself", (): void => {
    const asset: Record<string, unknown> = { version: "2.0" };
    assert.equal(object(asset, "asset"), asset);
  });

  test("refuses null, arrays and primitives by path", (): void => {
    for (const value of [null, undefined, [], "{}", 1])
      assert.throws(() => object(value, "asset"), { message: "asset must be an object." });
  });
});
