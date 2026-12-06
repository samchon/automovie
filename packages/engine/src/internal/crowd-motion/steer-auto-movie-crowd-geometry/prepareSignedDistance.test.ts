import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { edgesOf } from "./edgesOf";
import { prepareSignedDistance } from "./prepareSignedDistance";

// A 2 m square centred on the origin.
const distance = prepareSignedDistance(
  edgesOf([
    { x: -1, y: 0, z: -1 },
    { x: 1, y: 0, z: -1 },
    { x: 1, y: 0, z: 1 },
    { x: -1, y: 0, z: 1 },
  ]),
);

describe("prepareSignedDistance", () => {
  test("is negative inside by the depth to the nearest face", () => {
    assert.equal(distance(0, 0), -1);
    assert.equal(distance(0.5, 0), -0.5);
  });

  test("is the Euclidean distance outside, to a face or a corner", () => {
    assert.equal(distance(3, 0), 2);
    assert.equal(distance(4, 5), 5);
  });

  test("writes the outward normal at the nearest feature", () => {
    const normal = { x: 0, z: 0 };
    distance(3, 0, normal);
    assert.deepEqual([normal.x + 0, normal.z + 0], [1, 0]);
    distance(4, 5, normal);
    assert.ok(Math.abs(normal.x - 0.6) < 1e-15 && Math.abs(normal.z - 0.8) < 1e-15);
    distance(0.5, 0, normal);
    assert.deepEqual([normal.x + 0, normal.z + 0], [1, 0]);
  });
});
