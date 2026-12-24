import type { IAutoMovieQuaternion, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { levelGltfTransform } from "./levelGltfTransform";

function turned(x: number, y: number, z: number, w: number): IAutoMovieTransform {
  return { translation: { x: 1, y: 2, z: 3 }, rotation: { x, y, z, w }, scale: { x: 1, y: 1, z: 1 } };
}

test("levelGltfTransform divides by the length and notes a large miss once", (): void => {
  const crate: ReturnType<typeof levelGltfTransform> = levelGltfTransform(turned(0, 0.3827, 0, 0.9239));
  assert.ok(crate);
  const { x, y, z, w }: IAutoMovieQuaternion = crate.transform.rotation;
  assert.ok(Math.abs(Math.hypot(x, y, z, w) - 1) <= 2 ** -52);
  assert.ok(Math.abs(y / w - 0.3827 / 0.9239) < 1e-15);
  assert.equal(crate.notes.length, 1);
  assert.deepEqual(levelGltfTransform(turned(0, 0, 0, 1 + 2 ** -22))!.notes, []);
  const unit: IAutoMovieTransform = turned(0, 0, 0, 1);
  assert.equal(levelGltfTransform(unit)!.transform, unit);
});

test("levelGltfTransform refuses a rotation without a direction", (): void => {
  for (const value of [0, Infinity, NaN]) assert.equal(levelGltfTransform(turned(value, 0, 0, 0)), null);
});
