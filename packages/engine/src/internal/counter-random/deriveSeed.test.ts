import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deriveSeed } from "./deriveSeed";
import { hashFnv1a64 } from "./hashFnv1a64";
import { seedBytes } from "./seedBytes";

describe("hashFnv1a64", (): void => {
  test("matches the FNV-1a 64-bit reference values", (): void => {
    assert.equal(hashFnv1a64([]), "cbf29ce484222325");
    assert.equal(hashFnv1a64([0x61]), "af63dc4c8601ec8c");
    assert.equal(hashFnv1a64(new TextEncoder().encode("foobar")), "85944171f73967e8");
  });

  test("reads only each value's low eight bits", (): void => {
    assert.equal(hashFnv1a64([0x161]), hashFnv1a64([0x61]));
  });
});

describe("seedBytes", (): void => {
  test("ends the film seed and every ID, empty ones included, with 0xff", (): void => {
    assert.deepEqual([...seedBytes("a", ["", "é"])], [0x61, 0xff, 0xff, 0xc3, 0xa9, 0xff]);
  });

  test("keeps a surrogate pair whole across a 4,096-unit chunk", (): void => {
    const text: string = `${"a".repeat(4095)}\u{1F600}b`;
    assert.deepEqual([...seedBytes(text, [])], [...new TextEncoder().encode(text), 0xff]);
  });
});

describe("deriveSeed", (): void => {
  test("hashes the delimited UTF-8 fields in order", (): void => {
    assert.equal(deriveSeed("film", "a"), hashFnv1a64([...new TextEncoder().encode("film"), 0xff, 0x61, 0xff]));
    assert.notEqual(deriveSeed("film", "a", "b"), deriveSeed("film", "b", "a"));
    assert.notEqual(deriveSeed("film", "ab"), deriveSeed("film", "a", "b"));
  });
});
