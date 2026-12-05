import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicPoseAngles } from "./humanConicPoseAngles";

describe("humanConicPoseAngles", () => {
  test("reads the turn at each interior centre between its neighbouring directions", () => {
    const angles: number[] = humanConicPoseAngles([
      [0, 0, 0],
      [3, 0, 0],
      [3, 2, 0],
      [3, 2, 5],
      [4, 3, 5],
    ]);
    assert.equal(angles.length, 3);
    for (const [angle, expected] of [
      [angles[0]!, Math.PI / 2],
      [angles[1]!, Math.PI / 2],
      [angles[2]!, Math.PI / 2],
    ] as const)
      assert.ok(Math.abs(angle - expected) < 1e-15);
  });

  test("reads a straight joint as zero, a reversal as pi and an oblique joint by its angle", () => {
    assert.deepEqual(
      humanConicPoseAngles([
        [0, 0, 0],
        [1, 0, 0],
        [5, 0, 0],
      ]),
      [0],
    );
    assert.ok(
      Math.abs(
        humanConicPoseAngles([
          [0, 0, 0],
          [2, 0, 0],
          [0, 0, 0],
        ])[0]! - Math.PI,
      ) < 1e-15,
    );
    assert.ok(
      Math.abs(
        humanConicPoseAngles([
          [0, 0, 0],
          [1, 0, 0],
          [2, 1, 0],
        ])[0]! -
          Math.PI / 4,
      ) < 1e-15,
    );
  });

  test("reads no turn for a path of two centres", () => {
    assert.deepEqual(
      humanConicPoseAngles([
        [0, 0, 0],
        [0, 0, 7],
      ]),
      [],
    );
  });
});
