import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { identifier } from "./identifier";

describe("identifier", () => {
  test("returns a string with no surrounding whitespace unchanged", () => {
    assert.equal(identifier("src/a b.ts", "p"), "src/a b.ts");
    assert.equal(identifier("", "p"), "");
  });
  test("refuses padded text and non-strings", () => {
    for (const value of [" a", "a\n", 3, null])
      assert.throws(() => identifier(value, "row.id"), { message: "take-schema: row.id expected a string without surrounding whitespace" });
  });
});
