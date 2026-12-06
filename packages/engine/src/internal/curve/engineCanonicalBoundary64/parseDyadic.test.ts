import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { parseDyadic } from "./parseDyadic";

describe("parseDyadic", () => {
  test("parses canonical keys in the unit range", () => {
    assert.deepStrictEqual(parseDyadic("d:0p0"), { n: 0n, e: 0 });
    assert.deepStrictEqual(parseDyadic("d:3p-2"), { n: 3n, e: -2 });
    assert.deepStrictEqual(parseDyadic("d:1p0"), { n: 1n, e: 0 });
    assert.deepStrictEqual(parseDyadic("d:1p-2148"), { n: 1n, e: -2148 });
  });
  test("refuses spelling outside the canonical grammar", () => {
    for (const key of ["x", "d:Ap-1", "d:1p-01", "d:1p+1", "d:1"])
      assert.throws(() => parseDyadic(key), /Invalid canonical dyadic/);
    assert.throws(
      () => parseDyadic(`d:1${"0".repeat(546)}p0`),
      /Invalid canonical dyadic/,
    );
  });
  test("refuses exponents outside affine binary64 phase bounds", () => {
    assert.throws(() => parseDyadic("d:1p1"), /outside binary64 affine/);
    assert.throws(() => parseDyadic("d:1p-2149"), /outside binary64 affine/);
  });
  test("refuses even numerators and values above one", () => {
    assert.throws(() => parseDyadic("d:2p-2"), /Noncanonical/);
    assert.throws(() => parseDyadic("d:3p0"), /out-of-range/);
    assert.throws(() => parseDyadic("d:0p-1"), /Noncanonical/);
  });
});
