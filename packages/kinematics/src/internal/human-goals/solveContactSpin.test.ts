import { AutoMovieGeometryRomTolerance as tolerance } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { solveContactSpin } from "./solveContactSpin";

test("a narrow shared spin is admitted only inside both contact windows", () => {
  const spin = solveContactSpin(-180, 180, 0, (angle) => Math.max(0, 17.23 - angle, angle - 17.31));
  assert.ok(spin !== undefined && spin >= 17.23 && spin <= 17.23 + tolerance);
  assert.equal(solveContactSpin(-7, 3, 1, (angle) => Math.abs(angle + 7)), -7);
  assert.equal(solveContactSpin(-20, 0, -4, () => 0), -4);
  assert.equal(solveContactSpin(-20, 0, -4, (angle) => Math.abs(angle - 1)), undefined);
});
