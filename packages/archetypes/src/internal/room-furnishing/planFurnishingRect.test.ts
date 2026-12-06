import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planFurnishingRect } from "./planFurnishingRect";

describe("planFurnishingRect", (): void => {
  test("drops a box's height and keeps its X and Z spans", (): void => {
    assert.deepEqual(planFurnishingRect({ min: { x: -0.4, y: 0, z: -0.3 }, max: { x: 0.6, y: 1.8, z: 0.2 } }), {
      minX: -0.4,
      maxX: 0.6,
      minZ: -0.3,
      maxZ: 0.2,
    });
  });
});
