import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateUniqueBy } from "./validateUniqueBy";

function check(ids: readonly string[]): IAutoMovieConstraintViolation[] {
  const violations: IAutoMovieConstraintViolation[] = [];
  validateUniqueBy(
    ids.map((id: string, index: number): { id: string; path: string } => ({
      id,
      path: `$ids[${index}]`,
    })),
    "cue",
    violations,
  );
  return violations;
}

describe("validateUniqueBy", (): void => {
  test("distinct ids and an empty list admit nothing", (): void => {
    assert.deepEqual(check([]), []);
    assert.deepEqual(check(["a", "b", "A"]), []);
  });

  test("only later occurrences are reported, each at its own path", (): void => {
    assert.deepEqual(
      check(["a", "b", "a", "a", "b"]).map(({ path }) => path),
      ["$ids[2]", "$ids[3]", "$ids[4]"],
    );
  });

  test("a finding is one type violation naming the repeated id", (): void => {
    assert.deepEqual(check(["x", "x"]), [
      {
        kind: "type",
        path: "$ids[1]",
        expected: 'cue "x" must be unique',
        value: "x",
        severity: "error",
      },
    ]);
  });
});
