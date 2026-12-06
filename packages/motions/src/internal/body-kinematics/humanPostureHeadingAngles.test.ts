import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanPostureHeading } from "./humanPostureHeading";
import { humanPostureHeadingAngles } from "./humanPostureHeadingAngles";

const axis = (x: number, y: number, z: number) => AutoMovieEngineQuaternion.prepareAxisAngle({ x, y, z });

test("reads yaw, pitch and roll back from their intrinsic Y-X-Z product", () => {
  for (const [yaw, pitch, roll] of [[30, 20, -10], [-120, -45, 60], [0, 0, 0], [170, 5, -175]] as const) {
    const q = AutoMovieEngineQuaternion.multiply(axis(0, 1, 0)(yaw), AutoMovieEngineQuaternion.multiply(axis(1, 0, 0)(pitch), axis(0, 0, 1)(roll)));
    const read = humanPostureHeadingAngles(q);
    assert.ok(Math.abs(read.yaw - yaw) < 1e-9 && Math.abs(read.pitch - pitch) < 1e-9 && Math.abs(read.roll - roll) < 1e-9, `${yaw} ${pitch} ${roll}`);
  }
});

test("puts the whole turn in the yaw at a quarter-turn pitch", () => {
  const q = AutoMovieEngineQuaternion.multiply(axis(0, 1, 0)(50), AutoMovieEngineQuaternion.multiply(axis(1, 0, 0)(90), axis(0, 0, 1)(20)));
  const read = humanPostureHeadingAngles(q);
  // asin at one loses half the digits: a rounding of k ulps in the forward
  // axis moves the read by sqrt(2 k eps) radians.
  assert.ok(Math.abs(read.pitch - 90) < (Math.sqrt(2 * 8 * Number.EPSILON) * 180) / Math.PI, String(read.pitch));
  assert.equal(read.roll, 0);
  assert.ok(Math.abs(read.yaw - 30) < 1e-9, String(read.yaw));
});
