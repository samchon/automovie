import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { weightedQuaternionRow } from "./weightedQuaternionRow";

describe("weightedQuaternionRow", () => {
  test("scales by the square root of the share so the row's square carries the share (Markley 2007)", () => {
    assert.deepEqual(weightedQuaternionRow({ x: 0, y: 0.6, z: 0, w: 0.8 }, 4), [0, 1.2, 0, 1.6]);
    const row: number[] = weightedQuaternionRow({ x: 0.5, y: 0.5, z: 0.5, w: 0.5 }, 0.3);
    assert.ok(Math.abs(row.reduce((sum, v) => sum + v * v, 0) - 0.3) < 1e-16);
  });
});
