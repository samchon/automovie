import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeInvalidValue } from "./describeInvalidValue";

describe("describeInvalidValue", (): void => {
  test("prints exactly String(value) for printable values", (): void => {
    for (const value of [NaN, -0, Infinity, null, undefined, "x", [1, 2], { a: 1 }])
      assert.equal(describeInvalidValue(value), String(value));
  });

  test("names a value whose conversion throws instead of throwing", (): void => {
    const hostile: object = {
      toString(): string {
        throw new Error("no");
      },
    };
    assert.equal(describeInvalidValue(hostile), "an uninspectable value");
    assert.equal(describeInvalidValue(Symbol("s")), "Symbol(s)");
    assert.equal(describeInvalidValue(Object.create(null)), "an uninspectable value");
  });
});
