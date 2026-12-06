import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { comparePairs } from "./comparePairs";

describe("comparePairs", (): void => {
  test("orders by first id, then second, by UTF-16 code units", (): void => {
    assert.ok(comparePairs({ first: "a", second: "z" }, { first: "b", second: "a" }) < 0);
    assert.ok(comparePairs({ first: "a", second: "b" }, { first: "a", second: "a" }) > 0);
    assert.equal(comparePairs({ first: "a", second: "b" }, { first: "a", second: "b" }), 0);
    // "Z" (0x5a) sorts before "a" (0x61) by code unit, unlike a locale order.
    assert.ok(comparePairs({ first: "Z", second: "" }, { first: "a", second: "" }) < 0);
  });
});
