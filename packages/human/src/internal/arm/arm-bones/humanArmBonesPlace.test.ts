import type { AutoMovieVector3Tuple, IAutoMovieHumanArmBones } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanArmBonesPlace } from "./humanArmBonesPlace";

const TOLERANCE: number = 1e-9;

describe("humanArmBonesPlace", () => {
  test("stacks the elbow, radiale, stylion and wrist along the bind's bone directions", () => {
    // Acromion-radiale 300 mm with a 20 mm GH projection: the elbow centre
    // sits 0.0432 x 300 = 12.96 mm proximal of radiale, so the humerus is
    // 300 - 20 - 12.96 = 267.04 mm; the wrist is 1.5 mm past stylion.
    const bones: IAutoMovieHumanArmBones.IBones = humanArmBonesPlace(
      [10, 1400, 180],
      [0, -1, 0],
      [1, 0, 0],
      300,
      250,
      20,
    );
    assert.ok(Math.abs(bones.humerus - 267.04) <= TOLERANCE);
    near(bones.elbow, [10, 1400 - 267.04, 180]);
    near(bones.radiale, [10 + 12.96, 1400 - 267.04, 180]);
    near(bones.stylion, [10 + 262.96, 1400 - 267.04, 180]);
    near(bones.wrist, [10 + 264.46, 1400 - 267.04, 180]);
    assert.ok(Math.abs(bones.forearm - 264.46) <= TOLERANCE);
    // The forearm length is the elbow-to-wrist distance it reports.
    assert.ok(Math.abs(distance(bones.elbow, bones.wrist) - bones.forearm) <= TOLERANCE);
    assert.equal(bones.acromionRadiale, 300);
    assert.equal(bones.acromionProjection, 20);
  });

  test("refuses non-positive caliper lengths and a projection that leaves no humerus", () => {
    assert.throws(() => humanArmBonesPlace([0, 0, 0], [0, -1, 0], [0, -1, 0], 0, 250, 0));
    assert.throws(() => humanArmBonesPlace([0, 0, 0], [0, -1, 0], [0, -1, 0], 300, -1, 0));
    // 300 - 290 - 12.96 < 0: no positive humerus.
    assert.throws(() => humanArmBonesPlace([0, 0, 0], [0, -1, 0], [0, -1, 0], 300, 250, 290));
  });
});

function distance(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, k: number): void =>
    assert.ok(Math.abs(value - (expected[k] ?? Number.NaN)) <= TOLERANCE, `${actual} vs ${expected}`),
  );
}
