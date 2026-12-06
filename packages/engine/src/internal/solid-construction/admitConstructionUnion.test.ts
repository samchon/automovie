import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { admitConstructionUnion } from "./admitConstructionUnion";

describe("admitConstructionUnion", () => {
  test("unites two name sets without changing either", () => {
    const a: Set<string> = new Set(["x", "y"]);
    const b: Set<string> = new Set(["y", "z"]);
    assert.deepEqual(admitConstructionUnion(a, b), new Set(["x", "y", "z"]));
    assert.deepEqual([a, b], [new Set(["x", "y"]), new Set(["y", "z"])]);
  });
});
