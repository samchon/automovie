import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFootprint } from "./prepareFootprint";

const SQUARE = [
  { x: -1, y: 0, z: -1 },
  { x: 1, y: 0, z: -1 },
  { x: 1, y: 0, z: 1 },
  { x: -1, y: 0, z: 1 },
];

describe("prepareFootprint", () => {
  test("returns a still footprint as given, in a fresh array", () => {
    const read = prepareFootprint({ footprint: SQUARE });
    assert.deepEqual(read(4), SQUARE);
    assert.notEqual(read(4), SQUARE);
  });

  test("places a moving footprint at its position and yaw", () => {
    // A 90-degree yaw carries the obstacle's own +Z (ahead) onto world +X.
    const read = prepareFootprint({
      footprint: [{ x: 0, y: 0, z: 2 }, { x: 1, y: 0, z: 0 }],
      motion: () => ({ position: { x: 10, y: 3, z: -4 }, yaw: 90 }),
    });
    const [ahead, left] = read(0);
    assert.ok(Math.abs(ahead!.x - 12) < 1e-14 && Math.abs(ahead!.z + 4) < 1e-14, JSON.stringify(ahead));
    assert.ok(Math.abs(left!.x - 10) < 1e-14 && Math.abs(left!.z + 5) < 1e-14, JSON.stringify(left));
    assert.equal(ahead!.y, 0);
  });
});
