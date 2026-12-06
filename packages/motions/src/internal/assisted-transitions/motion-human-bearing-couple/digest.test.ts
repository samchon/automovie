import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { digest } from "./digest";

describe("digest", () => {
  test("matches the published 32-bit FNV-1a vectors", () => {
    // Fowler, Noll and Vo's reference vectors for FNV-1a 32.
    assert.equal(digest(""), "811c9dc5");
    assert.equal(digest("a"), "e40c292c");
    assert.equal(digest("foobar"), "bf9cf968");
  });

  test("writes eight lowercase hex digits for every text", () => {
    for (const text of ["", "a", "bearer|borne", "x".repeat(97)])
      assert.match(digest(text), /^[0-9a-f]{8}$/);
  });

  test("tells texts apart that differ in one character's place", () => {
    assert.notEqual(digest("ab"), digest("ba"));
  });
});
