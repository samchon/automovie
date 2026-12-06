import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMeanMomentum } from "./prepareMeanMomentum";

describe("prepareMeanMomentum", (): void => {
  // Interval midpoints of the linear momentum L(t) = (t, 2t, -t) at t = 0.5, 1.5, 2.5.
  const mids = [0.5, 1.5, 2.5].map((t: number) => ({ x: t, y: 2 * t, z: -t }));
  const node = prepareMeanMomentum(mids, 3);

  test("averages the two neighbouring midpoints at an interior node", (): void => {
    assert.deepEqual(node(1), { x: 1, y: 2, z: -1 });
    assert.deepEqual(node(2), { x: 2, y: 4, z: -2 });
  });

  test("extrapolates linearly at either end node", (): void => {
    assert.deepEqual(node(0), { x: 0, y: 0, z: 0 });
    assert.deepEqual(node(3), { x: 3, y: 6, z: -3 });
  });

  test("holds the single midpoint of one interval at both nodes", (): void => {
    const one = prepareMeanMomentum([{ x: 1, y: 2, z: 3 }], 1);
    assert.deepEqual(one(0), { x: 1, y: 2, z: 3 });
    assert.deepEqual(one(1), { x: 1, y: 2, z: 3 });
  });
});
