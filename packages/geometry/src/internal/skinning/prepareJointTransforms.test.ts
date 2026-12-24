import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieResolvedBone } from "@automovie/interface";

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

  test("gives a joint the side of the bone it hangs on, past the bones between that are no joints", () => {
    // Each link turns 80 degrees about +y from the one before: 0, 80, 160 and 240.
    const names: IAutoMovieResolvedBone["bone"][] = ["hips", "spine", "chest", "upperChest"];
    const pose = (step: number, flip: number): IAutoMovieResolvedBone[] =>
      names.map((bone: string, i: number): IAutoMovieResolvedBone => {
        const half: number = (i * step * Math.PI) / 360;
        const sign: number = i === flip ? -1 : 1;
        const rotation = { x: 0, y: sign * Math.sin(half), z: 0, w: sign * Math.cos(half) };
        return { bone, parent: names[i - 1] ?? null, localRotation: rotation, worldPosition: { x: 0, y: i, z: 0 }, worldRotation: rotation };
      });
    const read = prepareJointTransforms(["hips", "upperChest"], pose(0, -1));
    for (const flip of [-1, 1, 2, 3]) {
      const [, far] = read(pose(80, flip));
      close([far!.rotation.y, far!.rotation.w], [Math.sin((120 * Math.PI) / 180), Math.cos((120 * Math.PI) / 180)]);
    }
  });

  test("throws for a skin joint missing from the rest or the posed bones", () => {
    assert.throws(() => prepareJointTransforms(["spine"], [resolved(0, 1, 0, false)])([resolved(0, 1, 0, false)]), /"spine" is missing from the rest bones/);
    assert.throws(() => prepareJointTransforms(["hips"], [resolved(0, 1, 0, false)])([]), /"hips" is missing from the posed bones/);
  });
});
