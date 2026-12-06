import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateDeclaredReferences } from "./validateDeclaredReferences";

describe("validateDeclaredReferences", (): void => {
  test("reports each unresolved and each repeated reference by index", (): void => {
    const items: [unknown, unknown, string][] = [];
    const out = { push: (_: unknown, path: unknown, message: string, value: unknown): void => void items.push([path, value, message]) };
    validateDeclaredReferences(["a", "x", "a", "x"], new Set(["a", "b"]), "$refs", "part", out as unknown as IAutoMovieViolationAppendSink);
    assert.deepEqual(items, [
      ["$refs[1]", "x", 'part "x" does not resolve'],
      ["$refs[2]", "a", 'part "a" is duplicated'],
      ["$refs[3]", "x", 'part "x" does not resolve'],
      ["$refs[3]", "x", 'part "x" is duplicated'],
    ]);
  });
});
