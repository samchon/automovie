import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { hermite } from "./hermite";

describe("hermite", () => {
  test("places the inner controls a third of the chart width along each end derivative", () => {
    // P1 = a + da dy / 3 and P2 = b - db dy / 3 (Bezier-Hermite identity).
    assert.deepEqual(hermite([0, 0, 0], [3, 0, 0], [3, 0, 0], [3, 0, 0], 1), [
      [0, 0, 0],
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0],
    ]);
    assert.deepEqual(hermite([0, 0, 0], [0, 6, 0], [0, 0, 3], [3, 0, 0], 2), [
      [0, 0, 0],
      [0, 0, 2],
      [-2, 6, 0],
      [0, 6, 0],
    ]);
  });

  test("returns fresh endpoint triples", () => {
    const a: [number, number, number] = [1, 2, 3];
    const span = hermite(a, [4, 5, 6], [0, 0, 0], [0, 0, 0], 1);
    assert.notEqual(span[0], a);
  });
});
