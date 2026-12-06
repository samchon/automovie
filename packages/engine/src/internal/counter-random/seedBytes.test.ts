import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { seedBytes } from "./seedBytes";

describe("seedBytes", () => {
  test("terminates the seed and every ID with 0xff", () => {
    assert.deepEqual([...seedBytes("ab", ["c"])], [0x61, 0x62, 0xff, 0x63, 0xff]);
    assert.deepEqual([...seedBytes("", [])], [0xff]);
  });

  test("encodes text as UTF-8", () => {
    assert.deepEqual([...seedBytes("é", [])], [0xc3, 0xa9, 0xff]);
  });

  test("keeps a surrogate pair whole across a chunk boundary", () => {
    // U+1F600 straddles the 4096-unit chunk edge; UTF-8 F0 9F 98 80.
    const out: number[] = [...seedBytes("a".repeat(4095) + "\u{1F600}", [])];
    assert.equal(out.length, 4095 + 4 + 1);
    assert.deepEqual(out.slice(-5), [0xf0, 0x9f, 0x98, 0x80, 0xff]);
  });
});
