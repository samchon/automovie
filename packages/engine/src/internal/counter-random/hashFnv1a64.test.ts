import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { hashFnv1a64 } from "./hashFnv1a64";

const bytes = (text: string): number[] => [...new TextEncoder().encode(text)];

describe("hashFnv1a64", () => {
  test("returns the offset basis for no bytes", () => {
    assert.equal(hashFnv1a64([]), "cbf29ce484222325");
  });

  test("matches the published FNV-1a 64 test vectors", () => {
    // Fowler, Noll and Vo's reference test suite (test_fnv.c).
    assert.equal(hashFnv1a64(bytes("a")), "af63dc4c8601ec8c");
    assert.equal(hashFnv1a64(bytes("foobar")), "85944171f73967e8");
  });

  test("reads only each value's low eight bits", () => {
    assert.equal(hashFnv1a64([0x161]), hashFnv1a64([0x61]));
  });
});
