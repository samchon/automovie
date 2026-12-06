import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineValidation } from "../index";

test("reports each later occurrence of a repeated identifier", (): void => {
  const clean: IAutoMovieConstraintViolation[] = [];
  AutoMovieEngineValidation.validateUniqueBy(
    [
      { id: "a", path: "$.0" },
      { id: "b", path: "$.1" },
    ],
    "id",
    clean,
  );
  assert.deepEqual(clean.length, 0, "distinct");

  const found: IAutoMovieConstraintViolation[] = [];
  AutoMovieEngineValidation.validateUniqueBy(
    [
      { id: "a", path: "$.0" },
      { id: "b", path: "$.1" },
      { id: "a", path: "$.2" },
      { id: "a", path: "$.3" },
    ],
    "id",
    found,
  );
  assert.deepEqual(
    found.map((row: IAutoMovieConstraintViolation): string => row.path),
    ["$.2", "$.3"],
    "paths",
  );
});
