import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { rotationVector } from "./rotationVector";

const TOLERANCE: number = 1e-9;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) < TOLERANCE,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("rotationVector", () => {
  test("reads the turn from one rotation to another about their shared axis, in degrees", () => {
    const aboutY = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    near(rotationVector(aboutY(90), aboutY(120)), { x: 0, y: 30, z: 0 });
    near(rotationVector(aboutY(120), aboutY(90)), { x: 0, y: -30, z: 0 });
  });

  test("reads the shorter way round", () => {
    const aboutZ = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
    near(rotationVector(aboutZ(0), aboutZ(270)), { x: 0, y: 0, z: -90 });
  });

  test("measures the turn in the first rotation's frame: b = a · exp(v)", () => {
    const a = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
    const local = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(40);
    near(rotationVector(a, AutoMovieEngineQuaternion.multiply(a, local)), { x: 0, y: 40, z: 0 });
  });

  test("round-trips an axis and angle through the rotation it builds", () => {
    const axis: IAutoMovieVector3 = { x: 2 / 3, y: -1 / 3, z: 2 / 3 };
    const v = rotationVector(
      AutoMovieEngineQuaternion.identity(),
      AutoMovieEngineQuaternion.prepareAxisAngle(axis)(145),
    );
    near(v, { x: axis.x * 145, y: axis.y * 145, z: axis.z * 145 });
  });

  test("reads no turn between a rotation and its opposite quaternion", () => {
    const q = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 1, z: 0 })(60);
    near(rotationVector(q, { x: -q.x, y: -q.y, z: -q.z, w: -q.w }), { x: 0, y: 0, z: 0 });
  });
});
