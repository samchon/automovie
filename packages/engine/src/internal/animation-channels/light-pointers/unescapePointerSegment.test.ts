import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { escapePointerSegment } from "./escapePointerSegment";
import { unescapePointerSegment } from "./unescapePointerSegment";

describe("unescapePointerSegment", () => {
  test("restores slashes before tildes, as RFC 6901 requires", () => {
    assert.equal(unescapePointerSegment("a~1b"), "a/b");
    assert.equal(unescapePointerSegment("a~0b"), "a~b");
    assert.equal(unescapePointerSegment("~01"), "~1");
  });

  test("inverts escaping for any segment", () => {
    for (const segment of ["", "plain", "a/b/c", "~", "~~1//~0", "key~1"])
      assert.equal(unescapePointerSegment(escapePointerSegment(segment)), segment);
  });
});
