import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { segmentsEquineLibertyRows } from "./segmentsEquineLibertyRows";

describe("segmentsEquineLibertyRows", (): void => {
  test("measures the four bars between a limb's five joints", (): void => {
    // 3-4-5, 5-12-13, a unit step and an 8-15-17 triangle, each from the last joint.
    const chain = [
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 3, z: 4 },
      { x: 5, y: 15, z: 4 },
      { x: 5, y: 15, z: 5 },
      { x: 13, y: 15, z: 20 },
    ];
    assert.deepEqual(segmentsEquineLibertyRows(chain), [5, 13, 1, 17]);
  });
});
