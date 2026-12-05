import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { selectProductionTestFiles } from "../internal/testing/selectProductionTestFiles";
import { AutoMovieCliTest } from "./AutoMovieCliTest";

describe("AutoMovieCliTest.select", () => {
  test("delegates selection and its refusals to selectProductionTestFiles", () => {
    const names: readonly string[] = ["test_walk.ts", "test_turn.ts"];
    assert.deepEqual(
      [...AutoMovieCliTest.select(["--exclude=turn"], names)],
      [...selectProductionTestFiles(["--exclude=turn"], names)],
    );
    assert.throws(
      () => AutoMovieCliTest.select(["--include=missing"], names),
      /matched no test/u,
    );
  });
});
