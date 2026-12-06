import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { file } from "./file";

const digest: string = "0123456789abcdef".repeat(4);

describe("file", () => {
  test("returns the path of a well-formed file identity", () => {
    assert.equal(file({ path: "a.ts", sha256: digest }, "files[0]"), "a.ts");
  });
  test("refuses an uppercase or short digest", () => {
    for (const sha256 of [digest.toUpperCase(), digest.slice(1), 1])
      assert.throws(() => file({ path: "a.ts", sha256 }, "files[0]"), { message: "take-schema: files[0].sha256 expected a lowercase hexadecimal SHA-256 digest" });
  });
  test("checks the fields and path before the digest", () => {
    assert.throws(() => file({ path: " a", sha256: 0 }, "f"), { message: "take-schema: f.path expected a string without surrounding whitespace" });
    assert.throws(() => file({ path: "a" }, "f"), { message: "take-schema: f.sha256 required property" });
  });
});
