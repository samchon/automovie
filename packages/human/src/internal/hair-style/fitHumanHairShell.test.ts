import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairShell } from "../scalp-hair/IHumanHairShell";
import { fitHumanHairShell } from "./fitHumanHairShell";

/** A round head of 80 mm with an ear 20 mm high at its side, whose rim falls off over 15 degrees. */
const radius = (x: number, y: number, z: number): number =>
  0.08 + 0.02 * Math.max(0, 1 - AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(x, y), z) / (15 * Math.PI / 180));
const shell: IHumanHairShell = {
  base: -0.13,
  radius,
  clear(points: Float64Array, at: number, margin: number): void {
    const size: number = AutoMovieGeometryMath.hypot(points[at]!, points[at + 1]!, points[at + 2]!);
    const grow: number = Math.max(1, (radius(points[at]!, points[at + 1]!, points[at + 2]!) + margin) / size);
    for (let axis: number = 0; axis < 3; ++axis) points[at + axis]! *= grow;
  },
};

/** A root on the skull, some degrees over the middle of the ear. */
const rootAt = (degrees: number): Float64Array =>
  Float64Array.of(0, 0.08 * AutoMovieGeometryMath.sin(degrees * Math.PI / 180), 0.08 * AutoMovieGeometryMath.cos(degrees * Math.PI / 180));

test("hair that can pass over the ear lies on the whole shell", (): void => {
  assert.equal(fitHumanHairShell(shell, rootAt(5), 0.2), shell);
  // Away from the ear the shell is the skin, however short the hair is.
  assert.equal(fitHumanHairShell(shell, rootAt(40), 0.001), shell);
});

test("short hair beside the ear stays at the skin of its root", (): void => {
  const own: IHumanHairShell = fitHumanHairShell(shell, rootAt(5), 0.009);
  for (let degrees: number = 0; degrees <= 40; degrees += 5) {
    const point: Float64Array = rootAt(degrees);
    assert.ok(Math.abs(own.radius(point[0]!, point[1]!, point[2]!) - 0.08) < 1e-9);
    own.clear(point, 0, 0.0005);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(point[0]!, point[1]!, point[2]!) - 0.0805) < 1e-9, `${degrees} is moved to ${AutoMovieGeometryMath.hypot(point[0]!, point[1]!, point[2]!)}`);
  }
  // It never goes deeper than the skin where that lies lower.
  const low: IHumanHairShell = fitHumanHairShell({ ...shell, radius: (x, y, z): number => radius(x, y, z) - 0.002 * Number(z < 0.07) },
    rootAt(5), 0.009);
  assert.ok(Math.abs(low.radius(0, 0.08, 0) - 0.078) < 1e-9);
});
