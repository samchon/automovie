import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairShell } from "./IHumanHairShell";
import { prepareHumanHairShell } from "./prepareHumanHairShell";

test("clear pushes an interior point in the lower-ear transition outside the shell in one call", (): void => {
  const radius: number = 0.08;
  const shell: IHumanHairShell = prepareHumanHairShell({
    centre: [0, 0.9, 0],
    height: 0.095,
    neck: 0.75,
    radius: (): number => radius,
    girth: (): number => 0.045,
  });
  const margin: number = 0.0005;
  // Mid-transition below throat on a child-sized head, inside the shell by ~6 mm.
  const point: Float64Array = Float64Array.of(-0.02, -0.044, 0.056);
  const skinBefore: number = shell.radius(point[0]!, point[1]!, point[2]!);
  assert.ok(AutoMovieGeometryMath.hypot(point[0]!, point[1]!, point[2]!) < skinBefore);
  shell.clear(point, 0, margin);
  const distAfter: number = AutoMovieGeometryMath.hypot(point[0]!, point[1]!, point[2]!);
  const skinAfter: number = shell.radius(point[0]!, point[1]!, point[2]!);
  assert.ok(distAfter >= skinAfter + margin - 1e-6, `${distAfter} < ${skinAfter + margin}`);

  // A point already outside the shell + margin is left untouched.
  const outside: Float64Array = Float64Array.of(-0.02, -0.044, 0.085);
  const before: Float64Array = outside.slice();
  shell.clear(outside, 0, margin);
  assert.deepEqual(outside, before);
});
