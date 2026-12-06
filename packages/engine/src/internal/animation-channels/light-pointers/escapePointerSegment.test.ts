import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { escapePointerSegment } from "./escapePointerSegment";

describe("escapePointerSegment", () => {
  test("escapes tildes before slashes, as RFC 6901 requires", () => {
    assert.equal(escapePointerSegment("key"), "key");
    assert.equal(escapePointerSegment("a/b"), "a~1b");
    assert.equal(escapePointerSegment("a~b"), "a~0b");
    // "~1" must stay a tilde followed by 1, not become a slash on unescape.
    assert.equal(escapePointerSegment("~1"), "~01");
  });
});
