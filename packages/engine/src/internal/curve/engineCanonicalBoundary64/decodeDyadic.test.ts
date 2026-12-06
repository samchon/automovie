import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { decodeDyadic } from "./decodeDyadic";

describe("decodeDyadic", () => {
  test("decodes binary64 values exactly", () => {
    assert.deepStrictEqual(decodeDyadic(0.75), { n: 3n, e: -2 });
    assert.deepStrictEqual(decodeDyadic(1), { n: 1n, e: 0 });
    assert.deepStrictEqual(decodeDyadic(Number.MIN_VALUE), { n: 1n, e: -1074 });
  });
  test("decodes both signed zeros alike", () => {
    assert.deepStrictEqual(decodeDyadic(-0), { n: 0n, e: 0 });
    assert.deepStrictEqual(decodeDyadic(0), { n: 0n, e: 0 });
  });
  test("decodes 0.1 as its exact binary64 dyadic", () => {
    // 0.1 = 0x1999999999999a * 2^-56, normalized by one factor of two.
    assert.deepStrictEqual(decodeDyadic(0.1), {
      n: 0xccccccccccccdn,
      e: -55,
    });
  });
});
