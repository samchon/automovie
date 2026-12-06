import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareRelateHumanRotation } from "./prepareRelateHumanRotation";

/** A turn about an axis, as the `x, y, z, w` array a curve stores. */
function turn(axis: { x: number; y: number; z: number }, degrees: number): readonly number[] {
  const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(axis)(degrees);
  return [q.x, q.y, q.z, q.w];
}

/** Whether two triples agree to 1e-12. */
function near(got: readonly number[], expected: readonly number[]): boolean {
  return got.length === 3 && got.every((v: number, i: number): boolean => Math.abs(v - expected[i]!) < 1e-12);
}

const Z = { x: 0, y: 0, z: 1 };
const X = { x: 1, y: 0, z: 0 };

test("reads the rotation from the first quaternion to each later one in radians", () => {
  const relate = prepareRelateHumanRotation(turn(Z, 90));
  assert.ok(near(relate(turn(Z, 120)), [0, 0, Math.PI / 6]));
  assert.ok(near(relate(turn(Z, 60)), [0, 0, -Math.PI / 6]));
  assert.ok(near(relate(turn(Z, 90)), [0, 0, 0]));
});

test("reads the relation in the first rotation's own frame", () => {
  // After a quarter turn about z, the world x axis is the local -y axis.
  const from: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(Z)(90);
  const to: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.prepareAxisAngle(X)(30),
    from,
  );
  assert.ok(
    near(prepareRelateHumanRotation([from.x, from.y, from.z, from.w])([to.x, to.y, to.z, to.w]), [0, -Math.PI / 6, 0]),
  );
});

test("reads the shortest relation whichever sign the later quaternion carries", () => {
  const relate = prepareRelateHumanRotation(turn(Z, 0));
  const q: readonly number[] = turn(Z, 40);
  assert.ok(near(relate(q.map((v: number): number => -v)), relate(q)));
});
