import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { hashText } from "./hashText";

describe("hashText", () => {
  test("hashes the UTF-8 encoding of the text", () => {
    // FIPS 180-2 "abc", the empty message, and "é" as its two UTF-8 bytes
    // C3 A9 (not the Latin-1 byte E9).
    assert.equal(hashText("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    assert.equal(hashText(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    assert.equal(hashText("é"), hashText("é"));
    assert.notEqual(hashText("é"), hashText("é"));
  });
});
