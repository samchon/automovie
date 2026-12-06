import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readImageFacts } from "./readImageFacts";

describe("readImageFacts", (): void => {
  test("reads a PNG header and returns null for absent or unknown bytes", (): void => {
    // PNG signature, IHDR length 13, "IHDR", width 3, height 2 (big endian).
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 3, 0, 0, 0, 2]);
    assert.deepEqual(readImageFacts(png), { mediaType: "image/png", width: 3, height: 2 });
    assert.equal(readImageFacts(null), null);
    assert.equal(readImageFacts(undefined), null);
    assert.equal(readImageFacts(new Uint8Array(32)), null);
  });
});
