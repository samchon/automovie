import assert from "node:assert/strict";
import { test } from "vitest";

import { fitSlides } from "./fitSlides";

test("a single slide projects along its actual direction after rotation", () => {
  const axis = { x: 1 - Number.EPSILON, y: 0, z: 0 };
  const fit = fitSlides([axis], axis, [{ least: 0, most: 1 }]);
  assert.deepEqual(fit, { values: [1], cut: [0], omitted: 0 });
});

test("parallel and opposite slides take the travel left by a stopped neighbour", () => {
  const x = { x: 1, y: 0, z: 0 };
  for (const sign of [-1, 1]) {
    const axes = [x, { ...x, x: sign }];
    const bounds = [{ least: -0.1, most: 0.1 }, { least: -1, most: 1 }];
    const fit = fitSlides(axes, x, bounds);
    assert.equal(fit.values[0], 0.1);
    assert.ok(Math.abs(sign * fit.values[1]! - 0.9) < 1e-14);
    assert.ok(Math.abs(fit.cut[0]! - 0.4) < 1e-14);
    assert.deepEqual(fitSlides(axes, { ...x, x: 2 }, bounds).values, [0.1, sign]);
  }
});

test("a fixed displacement is subtracted before solving the other axes", () => {
  const x = { x: 1, y: 0, z: 0 };
  const y = { x: 0, y: 1, z: 0 };
  const wide = { least: -1, most: 1 };
  const fit = fitSlides([x, y, { x: 0.6, y: 0.8, z: 0 }], { x: 0.8, y: 0.4, z: 1 },
    [wide, wide, { least: 0.5, most: 0.5 }]);
  assert.deepEqual(fit.values, [0.5, 0, 0.5]);
});

test("a clipped slide omits only travel outside the mapped directions", () => {
  const x = { x: 1, y: 0, z: 0 };
  const y = { x: 0, y: 1, z: 0 };
  const limit = { least: 0, most: 1 };
  for (const axes of [[x], [x, y]]) {
    const fit = fitSlides(axes, { x: 2, y: 0, z: 0.25 }, axes.map(() => limit));
    assert.equal(fit.values[0], 1);
    assert.equal(fit.cut[0], 1);
    assert.equal(fit.omitted, 0.25);
  }
});
