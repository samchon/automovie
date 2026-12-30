import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { fitHumanLoftResidual } from "./fitHumanLoftResidual";

const field = ([x, , z]: AutoMovieVector3Tuple) => ({
  part: x < 0 ? "arm.right" : "arm",
  station: 1, share: 0, distance: z - 0.1, normal: [0, 0, 1] as AutoMovieVector3Tuple,
});

test("a measured correction leaves both guard values and slopes fixed and has only one crossing", () => {
  const fit = fitHumanLoftResidual(field, [0, 0, 0], [0, 0, 1], "arm", 4, 0.001);
  assert.ok(fit.accepted);
  for (const z of [-2, -1, 0, 1, 2]) {
    assert.ok(Math.abs(fit.field([0, 0, z]).distance - z) < 1e-12);
    assert.deepEqual(fit.field([0, 0, z]).normal, [0, 0, 1]);
  }
  for (const p of [[0, 0, 4], [0, 0, -4], [4, 0, 0], [-0.01, 0, 0]] as const)
    assert.deepEqual(fit.field([...p]), field([...p]));
  let previous = -Infinity;
  for (let i = -40; i <= 40; ++i) {
    const { distance } = fit.field([0, 0, i / 10]);
    assert.ok(distance > previous);
    previous = distance;
  }
});

test("a distant target, a tangent and a change of sheet reject the fit", () => {
  const p: AutoMovieVector3Tuple = [0, 0, 0];
  for (const fit of [
    fitHumanLoftResidual(field, p, [0, 0, 1], "arm", 0.15, 0.001),
    fitHumanLoftResidual(field, p, [0, 1, 0], "arm", 4, 0.001),
    fitHumanLoftResidual(field, p, [0, 0, 1], "arm.right", 4, 0.001),
  ]) {
    assert.equal(fit.accepted, false);
    assert.equal(fit.field, field);
  }
});
