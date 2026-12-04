import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeEnvironmentRide as Ride } from "./index";

test("a graded track banks about its three-dimensional tangent", (): void => {
  const path = Ride.trackedPath({
    points: [{ x: 1, y: 2, z: 5 }, { x: 1, y: 5, z: 9 }],
    banks: [0, 60],
  });
  assert.equal(path.length, 5);
  const middle = path.frame(2.5);
  near(middle.translation, { x: 1, y: 3.5, z: 7 });
  near(
    AutoMovieEngineQuaternion.rotateVector(middle.rotation, { x: 0, y: 0, z: 1 }),
    { x: 0, y: 0.6, z: 0.8 },
  );
  near(
    AutoMovieEngineQuaternion.rotateVector(middle.rotation, { x: 1, y: 0, z: 0 }),
    { x: Math.sqrt(3) / 2, y: 0.4, z: -0.3 },
  );
  assert.throws(() => path.frame(6));
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 256 * Number.EPSILON);
}
