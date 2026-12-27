import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairHelix } from "./IHumanHairHelix";
import { coilHumanHair } from "./coilHumanHair";

test.each([[0.0109, 2], [0.0109, 4], [0.007, 3], [0.004, 6]])("a coil of %d m has its circle and %d waves", (diameter: number, waves: number): void => {
  const { radius, pitch }: IHumanHairHelix = coilHumanHair(diameter, waves);
  const reduced: number = pitch / (2 * Math.PI);
  // The circle of the same curve, and the hair that one turn takes.
  assert.ok(Math.abs(2 * ((radius * radius) + (reduced * reduced)) / radius - diameter) < 1e-12);
  assert.ok(Math.abs(waves * 2 * Math.PI * AutoMovieGeometryMath.hypot(radius, reduced) - 0.05) < 1e-12);
});
