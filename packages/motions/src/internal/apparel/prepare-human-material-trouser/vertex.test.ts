import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { vertex } from "./vertex";

describe("vertex", () => {
  test("reads the particle's packed triple", () => {
    const points: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
    assert.deepEqual(vertex(points, 0), { x: 0, y: 1, z: 2 });
    assert.deepEqual(vertex(points, 2), { x: 6, y: 7, z: 8 });
  });
});
