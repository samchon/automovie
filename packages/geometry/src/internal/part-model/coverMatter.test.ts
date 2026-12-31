import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { rotateVector } from "../rotation/quaternion";
import { dot } from "../vectors/vector3";
import { coverMatter } from "./coverMatter";

test("a cover round a turned cylinder weighs as the tube between the two radii", (): void => {
  // A quarter turn about X carries the axis of the cylinder from Y to Z.
  const frame: IAutoMovieTransform = {
    translation: { x: 1, y: 2, z: 3 },
    rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const [inner, outer, height]: readonly [number, number, number] = [0.25, 0.3, 0.4];
  const form = (radius: number): IModelForm => primitiveForm({ type: "cylinder", radius, height }, frame);
  const cover = coverMatter([form(outer)], [form(inner)]);
  assert.ok(cover);
  const { volume, centroid, unit, inertiaRotation } = cover;
  const about = (axis: IAutoMovieVector3): number =>
    ([[unit.x, { x: 1, y: 0, z: 0 }], [unit.y, { x: 0, y: 1, z: 0 }], [unit.z, { x: 0, y: 0, z: 1 }]] as const)
      .reduce((sum, [moment, own]) => sum + moment * dot(rotateVector(inertiaRotation, own), axis) ** 2, 0);
  const squares: number = inner ** 2 + outer ** 2;
  for (const [value, expected] of [
    [volume, Math.PI * (outer ** 2 - inner ** 2) * height],
    [centroid.x, 1], [centroid.y, 2], [centroid.z, 3],
    [about({ x: 0, y: 0, z: 1 }), squares / 2],
    [about({ x: 1, y: 0, z: 0 }), squares / 4 + height ** 2 / 12],
    [about({ x: 0, y: 1, z: 0 }), squares / 4 + height ** 2 / 12],
  ] as const)
    assert.ok(Math.abs(value - expected) < 1e-12, `${value} is not ${expected}`);

  // A side without a form has been told where it was made.
  assert.equal(coverMatter([], [form(inner)]), null);
  assert.equal(coverMatter([form(outer)], []), null);
});
