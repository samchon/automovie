import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { objectivePhysicalStancePressure } from "./objectivePhysicalStancePressure";

describe("objectivePhysicalStancePressure", () => {
  const center = { x: 0, y: 1, z: 0 };
  const point = { x: 0, y: 0, z: 0 };

  test("weights momentum by IHMC's biped weights and adds yaw while swinging", () => {
    assert.deepEqual(objectivePhysicalStancePressure({ center, swinging: true, outlines: [], point }), {
      force: { x: 0.5, y: 0.02, z: 0.5 },
      yaw: { center, weight: 0.1 },
    });
  });

  test("holds no yaw in double support and adds the pressure command", () => {
    const outline = [point];
    assert.deepEqual(
      objectivePhysicalStancePressure({ center, swinging: false, outlines: [{ limb: 3, origin: point, outline }], point }),
      { force: { x: 0.5, y: 0.02, z: 0.5 }, pressure: { point, weight: 15, limb: 3 } },
    );
  });
});
