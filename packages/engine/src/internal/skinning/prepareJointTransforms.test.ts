import type { IAutoMovieResolvedBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointTransforms } from "./prepareJointTransforms";

const S: number = Math.SQRT1_2;

function resolved(x: number, y: number, z: number, yaw: boolean): IAutoMovieResolvedBone {
  const rotation = yaw ? { x: 0, y: S, z: 0, w: S } : { x: 0, y: 0, z: 0, w: 1 };
  return { bone: "hips", localRotation: rotation, worldPosition: { x, y, z }, worldRotation: rotation };
}

function close(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, value] of expected.entries()) assert.ok(Math.abs(actual[i]! - value) <= 1e-12, `[${i}]: received ${actual[i]}, expected ${value}`);
}

describe("prepareJointTransforms", () => {
  test("maps the rest bone onto the posed one as a rotation, translation and dual part", () => {
    // Rest at (0, 1, 0); posed at (2, 1, 0), turned 90 degrees about +y.
    const [joint] = prepareJointTransforms(["hips"], [resolved(0, 1, 0, false)])([resolved(2, 1, 0, true)]);
    close([joint!.rotation.x, joint!.rotation.y, joint!.rotation.z, joint!.rotation.w], [0, S, 0, S]);
    close([joint!.translation.x, joint!.translation.y, joint!.translation.z], [2, 0, 0]);
    // Half of (2, 0, 0, 0) (0, S, 0, S) = (S, 0, S, 0).
    close([joint!.dual.x, joint!.dual.y, joint!.dual.z, joint!.dual.w], [S, 0, S, 0]);
  });

  test("throws for a skin joint missing from the rest or the posed bones", () => {
    assert.throws(() => prepareJointTransforms(["spine"], [resolved(0, 1, 0, false)])([resolved(0, 1, 0, false)]), /"spine" is missing from the rest bones/);
    assert.throws(() => prepareJointTransforms(["hips"], [resolved(0, 1, 0, false)])([]), /"hips" is missing from the posed bones/);
  });
});
