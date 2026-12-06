import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crossBasisColumn } from "./crossBasisColumn";

describe("crossBasisColumn", () => {
  const x = { x: 1, y: 0, z: 0 };
  const y = { x: 0, y: 1, z: 0 };
  const z = { x: 0, y: 0, z: 1 };

  test("crosses the two following columns cyclically", () => {
    assert.deepEqual(crossBasisColumn([null, y, z], 0), x);
    assert.deepEqual(crossBasisColumn([x, null, z], 1), y);
    assert.deepEqual(crossBasisColumn([x, y, null], 2), z);
  });

  test("ignores the column it replaces", () => {
    assert.deepEqual(crossBasisColumn([{ x: 5, y: 5, z: 5 }, y, z], 0), x);
  });
});
