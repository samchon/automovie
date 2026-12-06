import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { frontHandheldDevice } from "./frontHandheldDevice";

describe("frontHandheldDevice", (): void => {
  test("centres the frame on the +Z face at the given height, +Y out and +X across", (): void => {
    for (const [y, depth] of [
      [0.1, 0.008],
      [0.0325, 0.044],
    ] satisfies [number, number][]) {
      const frame = frontHandheldDevice(y, depth);
      assert.ok(vclose(frame.translation, { x: 0, y, z: depth / 2 }, 1e-12));
      near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
      near(AutoMovieEngineQuaternion.rotateVector(frame.rotation, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
    }
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(vclose(actual, expected, 1e-12), `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}
