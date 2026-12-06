import type {
  AutoMovieHumanoidBone,
  IAutoMovieBoneBuffer,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bufferBones } from "./bufferBones";

const S: number = Math.SQRT1_2;

function bone(
  name: AutoMovieHumanoidBone,
  position: [number, number, number],
  rotation: [number, number, number, number],
): IAutoMovieResolvedBone {
  const [x, y, z, w] = rotation;
  return {
    bone: name,
    localRotation: { x: 0, y: 0, z: 0, w: 1 },
    worldPosition: { x: position[0], y: position[1], z: position[2] },
    worldRotation: { x, y, z, w },
  };
}

// The hips rest a quarter turn about z at (1, 0, 0); the spine is level.
const rest: IAutoMovieResolvedBone[] = [
  bone("hips", [1, 0, 0], [0, 0, S, S]),
  bone("spine", [0, 0, 1], [0, 0, 0, 1]),
];

function near(actual: Float64Array, expected: number[], what: string): void {
  assert.ok(
    [...actual].every(
      (value: number, k: number): boolean =>
        Math.abs(value - expected[k]!) <= 1e-12,
    ),
    `${what}: ${[...actual]}`,
  );
}

describe("bufferBones", () => {
  test("copies points and directions bit for bit at rest and after reset", () => {
    const buffer: IAutoMovieBoneBuffer = bufferBones(rest);
    const p: Float64Array = Float64Array.from([-0, 0.1 + 0.2, 1e-310]);
    const out: Float64Array = new Float64Array(3);
    for (const read of [buffer.apply, buffer.turn]) {
      read(0, p, 0, out, 0);
      assert.ok(
        [...out].every((v: number, k: number): boolean => Object.is(v, p[k])),
        `${[...out]}`,
      );
    }
    buffer.update([
      bone("hips", [0, 0, 5], [0, 0, 1, 0]),
      bone("spine", [0, 0, 1], [0, 0, 0, 1]),
    ]);
    buffer.reset();
    buffer.apply(0, p, 0, out, 0);
    assert.ok(
      [...out].every((v: number, k: number): boolean => Object.is(v, p[k])),
      "reset",
    );
  });

  test("moves a point by the rest-to-pose rotation about the bone and its new origin", () => {
    const buffer: IAutoMovieBoneBuffer = bufferBones(rest);
    // Posed a half turn about z at (0, 0, 5): the motion is the half turn
    // after undoing the rest quarter turn, a quarter turn about z.
    buffer.update([
      bone("hips", [0, 0, 5], [0, 0, 1, 0]),
      bone("spine", [0, 0, 1], [0, 0, 0, 1]),
    ]);
    const out: Float64Array = new Float64Array(3);
    // (2, 0, 0) is (1, 0, 0) from the rest origin, turned to (0, 1, 0).
    buffer.apply(0, Float64Array.from([2, 0, 0]), 0, out, 0);
    near(out, [0, 1, 5], "apply");
    buffer.turn(0, Float64Array.from([1, 0, 0]), 0, out, 0);
    near(out, [0, 1, 0], "turn");
    near(buffer.rotations.subarray(0, 4), [0, 0, S, S], "rotation");
    // The unmoved spine keeps its points.
    buffer.apply(1, Float64Array.from([3, 4, 5]), 0, out, 0);
    near(out, [3, 4, 5], "spine");
  });

  test("indexes bones by name and refuses a mismatched pose", () => {
    const buffer: IAutoMovieBoneBuffer = bufferBones(rest);
    assert.deepEqual(buffer.bones, ["hips", "spine"]);
    assert.equal(buffer.index("spine"), 1);
    assert.throws(
      () => buffer.index("head"),
      /^Error: bone head is missing from the rest or posed bones$/,
    );
    assert.throws(
      () => buffer.update(rest.slice(0, 1)),
      /^Error: posed bones number 1, rest bones 2$/,
    );
    assert.throws(
      () => buffer.update([rest[1]!, rest[0]!]),
      /^Error: posed bone 0 is spine, rest bone hips$/,
    );
  });
});
