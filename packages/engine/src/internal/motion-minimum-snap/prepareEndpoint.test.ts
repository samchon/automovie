import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEndpoint } from "./prepareEndpoint";

describe("prepareEndpoint", () => {
  test("reads the four endpoint derivatives at the offset with the snap", () => {
    const v = (n: number) => ({ x: n, y: -n, z: 2 * n });
    const endpoints = [v(1), v(2), v(3), v(4), v(5), v(6), v(7), v(8)];
    const read = prepareEndpoint(endpoints, 4, v(9));
    assert.deepEqual(read(), { position: v(5), velocity: v(6), acceleration: v(7), jerk: v(8), snap: v(9) });
  });

  test("keeps its values when the inputs or an earlier read change", () => {
    const endpoints = [{ x: 1, y: 1, z: 1 }, { x: 2, y: 2, z: 2 }, { x: 3, y: 3, z: 3 }, { x: 4, y: 4, z: 4 }];
    const snap = { x: 5, y: 5, z: 5 };
    const read = prepareEndpoint(endpoints, 0, snap);
    endpoints[0]!.x = 99;
    snap.x = 99;
    const first = read();
    first.velocity.x = 99;
    assert.equal(read().position.x, 1);
    assert.equal(read().velocity.x, 2);
    assert.equal(read().snap.x, 5);
  });
});
