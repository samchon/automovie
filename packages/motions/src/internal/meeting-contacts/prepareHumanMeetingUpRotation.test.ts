import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanMeetingUpRotation } from "./prepareHumanMeetingUpRotation";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) < 1e-12,
    `${JSON.stringify(actual)} != ${JSON.stringify(expected)}`,
  );
}

describe("prepareHumanMeetingUpRotation", () => {
  const rotation = prepareHumanMeetingUpRotation();

  test("turns the local up onto parallel, opposite and oblique normals of any length", () => {
    const cases: readonly [IAutoMovieVector3, IAutoMovieVector3][] = [
      [{ x: 0, y: 3, z: 0 }, UP],
      [{ x: 0, y: -2, z: 0 }, { x: 0, y: -1, z: 0 }],
      [{ x: 3, y: 4, z: 0 }, { x: 0.6, y: 0.8, z: 0 }],
      [{ x: 0, y: 0, z: -5 }, { x: 0, y: 0, z: -1 }],
    ];
    for (const [normal, expected] of cases)
      close(AutoMovieEngineQuaternion.rotateVector(rotation(normal), UP), expected);
  });

  test("takes the shortest turn: its angle is the one between up and the normal", () => {
    // The angle of a unit quaternion is 2 acos(w); the shortest turn from up
    // to n is acos(n.y) for a unit n, 0.6435 rad for (3, 4, 0) / 5.
    for (const normal of [
      { x: 3, y: 4, z: 0 },
      { x: -1, y: 0, z: 1 },
      { x: 0.2, y: -0.9, z: 0.1 },
    ]) {
      const q: IAutoMovieQuaternion = rotation(normal);
      const n: number = Math.hypot(normal.x, normal.y, normal.z);
      assert.ok(Math.abs(2 * Math.acos(Math.min(1, Math.abs(q.w))) - Math.acos(normal.y / n)) < 1e-12);
      // The axis lies in the horizontal plane: the turn adds no twist about up.
      assert.ok(Math.abs(q.y) < 1e-15);
    }
  });

  test("returns the identity on up and a half turn about +x on down", () => {
    assert.deepEqual(rotation({ x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 0, w: 1 });
    const flipped: IAutoMovieQuaternion = rotation({ x: 0, y: -1, z: 0 });
    close(AutoMovieEngineQuaternion.rotateVector(flipped, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
    close(AutoMovieEngineQuaternion.rotateVector(flipped, { x: 0, y: 0, z: 1 }), { x: 0, y: 0, z: -1 });
  });
});
