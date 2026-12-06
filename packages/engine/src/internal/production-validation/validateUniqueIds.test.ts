import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateUniqueIds } from "./validateUniqueIds";

test("validateUniqueIds reports a repeated record id at the later record's id path", (): void => {
  const found: IAutoMovieConstraintViolation[] = [];
  validateUniqueIds(
    [{ id: "x" }, { id: "y" }, { id: "x" }],
    "items",
    "node",
    found,
  );
  assert.deepEqual(found.length, 1, "count");
  assert.deepEqual(found[0]!.path, "items[2].id", "path");
  assert.deepEqual(found[0]!.kind, "type", "kind");
  assert.deepEqual(found[0]!.value, "x", "value");
});
