import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { worlds } from "./worlds";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const quarter = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("worlds", () => {
  test("composes each frame onto its parent's world frame", () => {
    const result = worlds(
      [
        { position: { x: 1, y: 0, z: 0 }, rotation: quarter },
        { position: { x: 0, y: 0, z: 1 }, rotation: identity },
        { position: { x: 5, y: 5, z: 5 }, rotation: identity },
      ],
      [-1, 0, -1],
    );
    // A quarter turn about +Y carries local +Z onto world +X.
    assert.ok(Math.abs(result[1]!.position.x - 2) < 1e-12);
    assert.ok(Math.abs(result[1]!.position.z) < 1e-12);
    assert.deepEqual(result[2]!.position, { x: 5, y: 5, z: 5 });
  });
});
