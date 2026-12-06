import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requireEnvironmentPath } from "./requireEnvironmentPath";

test("admits nonblank untrimmed segments", (): void => {
  assert.doesNotThrow(() => requireEnvironmentPath("house", "$input.id"));
  assert.doesNotThrow(() => requireEnvironmentPath("house/ground floor/door", "$input.id"));
});

test("refuses empty segments and segments with outer whitespace at the given path", (): void => {
  for (const value of ["", "house/", "/house", "house//door", " house", "house/door "])
    assert.throws(
      () => requireEnvironmentPath(value, "$input.items[\"a\"]"),
      (error: unknown): boolean => error instanceof Error && error.message === `$input.items["a"]: invalid environment path "${value}"`,
    );
});
