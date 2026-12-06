import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { mirrorPhysicalHullPoints } from "./mirrorPhysicalHullPoints";

describe("mirrorPhysicalHullPoints", () => {
  test("reflects each point across the YZ plane into fresh records", () => {
    const points = [
      { x: 1, y: 2, z: 3 },
      { x: -4, y: 5, z: -6 },
    ];
    const mirrored = mirrorPhysicalHullPoints(points);
    assert.deepEqual(mirrored, [
      { x: -1, y: 2, z: 3 },
      { x: 4, y: 5, z: -6 },
    ]);
    assert.notEqual(mirrored[0], points[0]);
    assert.deepEqual(points[0], { x: 1, y: 2, z: 3 });
  });

  test("turns a zero X into negative zero", () => {
    assert.ok(Object.is(mirrorPhysicalHullPoints([{ x: 0, y: 0, z: 0 }])[0]!.x, -0));
  });
});
