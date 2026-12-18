import type { IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { Quaternion, Vector3 } from "three";
import { test } from "vitest";

import { alignHumanVectors } from "./alignHumanVectors";

const TURN: Quaternion = new Quaternion().setFromAxisAngle(
  new Vector3(2, -1, 3).normalize(),
  2.1,
);

function rotate(
  vectors: readonly number[],
  { x, y, z, w }: IAutoMovieQuaternion,
): number[] {
  const turn: Quaternion = new Quaternion(x, y, z, w);
  return Array.from({ length: vectors.length / 3 }, (_: unknown, i: number) =>
    new Vector3().fromArray(vectors, 3 * i).applyQuaternion(turn).toArray(),
  ).flat();
}

function gap(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(...a.map((x: number, i: number): number => x - b[i]!));
}

test("turned vectors give their rotation back", (): void => {
  for (const from of [
    // A plane pair is completed by its normal.
    [0.2, 0.1, 0, -0.1, 0.3, 0.05],
    [0.2, 0.1, 0, -0.1, 0.3, 0.05, 0.4, -0.2, 0.3, 0, 0, -0.7],
  ]) {
    const to: number[] = rotate(from, TURN);
    const { x, y, z, w }: IAutoMovieQuaternion = alignHumanVectors(from, to);
    assert.ok(Math.abs(TURN.dot(new Quaternion(x, y, z, w))) > 1 - 1e-12);
  }
});

test("one pair takes the shortest arc, whatever the lengths", (): void => {
  const turn: IAutoMovieQuaternion = alignHumanVectors([0.3, 0, 0], [0, 0.1, 0]);
  assert.ok(gap(rotate([0.3, 0, 0], turn), [0, 0.3, 0]) < 1e-12);
  assert.ok(Math.abs(Math.abs(turn.z) - Math.SQRT1_2) < 1e-12);
});

test("collinear pairs align without a normal of their own", (): void => {
  const from: number[] = [0.1, 0.2, 0.3, 0.2, 0.4, 0.6];
  const to: number[] = rotate(from, TURN);
  assert.ok(gap(rotate(from, alignHumanVectors(from, to)), to) < 1e-9);
});

test("unequal images take the rotation that leaves the least squares", (): void => {
  const from: number[] = [0.2, 0.1, 0, -0.1, 0.3, 0.05, 0.4, -0.2, 0.3];
  const to: number[] = rotate(from, TURN).map(
    (x: number, i: number): number => x + 0.05 * Math.sin(3 * i + 1),
  );
  // The source adds the first two vectors' normals, scaled to their first
  // vector, before it fits.
  function complete(vectors: readonly number[]): number[] {
    const a: Vector3 = new Vector3().fromArray(vectors, 0);
    const b: Vector3 = new Vector3().fromArray(vectors, 3);
    return [
      ...vectors,
      ...a.clone().cross(b).normalize().multiplyScalar(a.length()).toArray(),
    ];
  }
  const turn: IAutoMovieQuaternion = alignHumanVectors(from, to);
  const best: number = gap(rotate(complete(from), turn), complete(to));
  for (const axis of [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)])
    for (const angle of [-1e-3, 1e-3]) {
      const near: Quaternion = new Quaternion()
        .setFromAxisAngle(axis, angle)
        .multiply(new Quaternion(turn.x, turn.y, turn.z, turn.w));
      assert.ok(gap(rotate(complete(from), near), complete(to)) > best);
    }
});
