import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { valued } from "./valued";

const E: number = Math.SQRT2 - 1;

describe("valued", () => {
  test("lifts values to station jets held constant along the station", () => {
    const out = valued({
      extents: [1, 2, 3, 4],
      shoulders: [E, E, E, E],
      splits: [[0.5, 0.5, 1, 0.3], [0.5, 0.5, 2, 0.3], [0.5, 0.5, 3, 0.3], [0.5, 0.5, 4, 0.3]],
    });
    assert.ok(out.success);
    if (!out.success) return;
    assert.deepEqual(out.value.points[0], [
      [1, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0],
    ]);
    // Each quarter holds its guide and its one split.
    assert.equal(out.value.points.length, 8);
    // A constant angle has no station derivative in its tangent.
    const tangentJet = out.value.tangents[1]![0];
    const expectedJet = [Math.cos(1), 0, 0, 0, 0, 0];
    assert.equal(tangentJet.length, expectedJet.length);
    expectedJet.forEach((expected: number, index: number): void =>
      assert.ok(Math.abs(tangentJet[index]! - expected) <= 1e-15, `jet[${index}]`),
    );
  });

  test("refuses a source declaring both split forms", () => {
    const out = valued({
      extents: [1, 1, 1, 1],
      shoulders: [E, E, E, E],
      splits: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]],
      pieces: [[], [], [], []],
    });
    assert.equal(out.success, false);
  });
});
