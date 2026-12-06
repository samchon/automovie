import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readResidual } from "./readResidual";

const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("readResidual", () => {
  test("reads the first witness less the second", () => {
    const read = (x: number, y: number, z: number): number[] => [x, y, z];
    // Witnesses (1, 0, 0) and (1, 3, 0).
    assert.deepEqual(readResidual(v(0, 0, 0), v(4, 0, 0), v(1, 3, -3), v(1, 3, 1), read), [0, -3, 0]);
  });

  test("reads a zero residual when both segments are one point", () => {
    const read = (x: number, y: number, z: number): number[] => [x, y, z];
    assert.deepEqual(readResidual(v(1, 1, 1), v(1, 1, 1), v(1, 1, 1), v(1, 1, 1), read), [0, 0, 0]);
  });
});
