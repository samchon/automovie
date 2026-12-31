import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { rotateVector } from "../rotation/quaternion";
import { dot } from "../vectors/vector3";
import { remainingMatter } from "./remainingMatter";

type Matter = ReturnType<typeof remainingMatter>;

/** A cube with its middle on the X axis. */
const cube = (side: number, x: number): Matter => ({
  volume: side ** 3,
  centroid: { x, y: 0, z: 0 },
  unit: { x: side ** 2 / 6, y: side ** 2 / 6, z: side ** 2 / 6 },
  inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
});

/** Moment about an axis through the centre, for each unit of mass. */
const about = ({ unit, inertiaRotation }: Matter, axis: IAutoMovieVector3): number =>
  ([[unit.x, { x: 1, y: 0, z: 0 }], [unit.y, { x: 0, y: 1, z: 0 }], [unit.z, { x: 0, y: 0, z: 1 }]] as const)
    .reduce((sum, [moment, own]) => sum + moment * dot(rotateVector(inertiaRotation, own), axis) ** 2, 0);

test("a cube with a hole beside its middle keeps the matter that the parallel axis theorem gives", (): void => {
  const close = (value: number, expected: number): void =>
    assert.ok(Math.abs(value - expected) < 1e-14, `${value} is not ${expected}`);
  const left: Matter = remainingMatter([cube(2, 0)], [cube(1, 0.25)]);
  close(left.volume, 7);
  close(left.centroid.x, -0.25 / 7);
  close(left.centroid.y, 0);
  close(left.centroid.z, 0);
  // About X both middles lie on the axis. About Y and Z the hole lies 1/4 m away, and the rest 1/28 m.
  close(about(left, { x: 1, y: 0, z: 0 }), (8 * 4 / 6 - 1 / 6) / 7);
  const side: number = (8 * 4 / 6 - (1 / 6 + 1 / 16) - 7 / 28 ** 2) / 7;
  close(about(left, { x: 0, y: 1, z: 0 }), side);
  close(about(left, { x: 0, y: 0, z: 1 }), side);

  // A cube that is stated and taken out again leaves no trace, and a cube alone stays as it is.
  const apart: Matter = remainingMatter([cube(2, 0), cube(1, 5)], [cube(1, 0.25), cube(1, 5)]);
  close(apart.volume, 7);
  close(apart.centroid.x, -0.25 / 7);
  close(about(remainingMatter([cube(2, 3)], []), { x: 0, y: 1, z: 0 }), 4 / 6);
});

test("nothing is left where as much or more is taken out", (): void => {
  assert.throws(() => remainingMatter([cube(1, 0)], [cube(1, 0)]), RangeError);
  assert.throws(() => remainingMatter([cube(1, 0)], [cube(2, 0)]), RangeError);
});
