import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { smallGripsHandheldDevice } from "./smallGripsHandheldDevice";

describe("smallGripsHandheldDevice", (): void => {
  test("holds the case in a rear power grip over its middle 60 percent and a lateral pinch 2 cm up", (): void => {
    const [width, height, depth] = [0.07, 0.15, 0.008];
    const [grip, pinch] = smallGripsHandheldDevice(width, height, depth);
    assert.ok(grip !== undefined && pinch !== undefined);
    assert.equal(grip.id, "grip");
    assert.equal(grip.grip, "power");
    assert.equal(grip.aperture, depth);
    assert.ok(Math.abs((grip.length ?? 0) - 0.6 * height) <= 1e-12);
    near(grip.frame.translation, { x: 0, y: 0.4 * height, z: 0 });
    near(axis(grip, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 });
    near(axis(grip, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 });

    assert.equal(pinch.id, "pinch");
    assert.equal(pinch.grip, "lateral");
    assert.equal(pinch.aperture, depth);
    assert.equal(pinch.length, width);
    near(pinch.frame.translation, { x: 0, y: 0.02, z: 0 });
    near(axis(pinch, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
  });
});

function axis(affordance: IAutoMovieAffordance, local: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(affordance.frame.rotation, local);
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(vclose(actual, expected, 1e-12), `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}
