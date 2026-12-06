import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { endpointPrepareQuadrupedPose } from "./endpointPrepareQuadrupedPose";

const UNIT = { x: 1, y: 1, z: 1 };

describe("endpointPrepareQuadrupedPose", (): void => {
  test("reaches the bar's length up local +Y from the joint", (): void => {
    const end = endpointPrepareQuadrupedPose(
      { translation: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: UNIT },
      0.5,
    );
    assert.deepEqual(end, { x: 1, y: 2.5, z: 3 });
  });

  test("turns the bar with the frame", (): void => {
    // A half turn about X points local +Y down.
    const down = endpointPrepareQuadrupedPose(
      { translation: { x: 0, y: 1, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 }, scale: UNIT },
      0.25,
    );
    assert.ok(Math.abs(down.x) < 1e-12);
    assert.ok(Math.abs(down.y - 0.75) < 1e-12);
    assert.ok(Math.abs(down.z) < 1e-12);
    // A quarter turn about Z points local +Y along -X.
    const side = endpointPrepareQuadrupedPose(
      {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        scale: UNIT,
      },
      2,
    );
    assert.ok(Math.abs(side.x + 2) < 1e-12);
    assert.ok(Math.abs(side.y) < 1e-12);
    assert.ok(Math.abs(side.z) < 1e-12);
  });
});
