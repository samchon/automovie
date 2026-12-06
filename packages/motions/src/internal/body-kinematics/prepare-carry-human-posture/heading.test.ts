import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { heading } from "./heading";

test("reads the yaw of the rotated forward axis, degrees", () => {
  const yaw = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  for (const degrees of [0, 30, -75, 179]) assert.ok(Math.abs(heading(yaw(degrees)) - degrees) < 1e-9, `${degrees}`);
});

test("ignores a pitch that keeps the forward axis's horizontal direction", () => {
  const turned = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(40),
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(25),
  );
  assert.ok(Math.abs(heading(turned) - 40) < 1e-9);
});
