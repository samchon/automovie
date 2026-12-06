import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compare } from "./compare";

describe("compare", () => {
  const zero = { value: 0, key: "d:0p0" };
  const tiny = { value: 0, key: "d:1p-1075" };
  const half = { value: 0.5, key: "d:1p-1" };
  test("orders by exact keys, not by equal numeric views", () => {
    assert.equal(compare(tiny, zero), 1);
    assert.equal(compare(zero, tiny), -1);
    assert.equal(compare(half, half), 0);
    assert.equal(compare(half, tiny), 1);
  });
  test("refuses noncanonical keys and disagreeing views", () => {
    assert.throws(
      () => compare({ value: 0.5, key: "d:2p-2" }, half),
      /Noncanonical/,
    );
    assert.throws(
      () => compare(half, { value: 0.25, key: "d:1p-1" }),
      /key and numeric value disagree/,
    );
  });
});
