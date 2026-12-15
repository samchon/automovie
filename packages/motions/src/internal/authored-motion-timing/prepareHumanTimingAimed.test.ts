import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanTimingAimed } from "./prepareHumanTimingAimed";

test("adds the same time for each decade of distance, whatever the target width", () => {
  const point = prepareHumanTimingAimed(0);
  const wide = prepareHumanTimingAimed(0.05);
  const decade: number = point(2) - point(0.2);
  assert.ok(decade > 0);
  assert.ok(Math.abs(wide(2) - wide(0.2) - decade) < 1e-12);
  assert.ok(Math.abs(point(20) - point(2) - decade) < 1e-12);
  // A wider stop adds one constant time at every distance.
  assert.ok(wide(0.2) > point(0.2));
  assert.ok(Math.abs(wide(2) - point(2) - (wide(0.2) - point(0.2))) < 1e-12);
});

test("holds the time of the shortest measured amplitude below it", () => {
  const aimed = prepareHumanTimingAimed(0);
  assert.equal(aimed(0.05), aimed(0.17));
  assert.equal(aimed(-1), aimed(0.17));
  assert.ok(aimed(0.18) > aimed(0.17));
});

test("reads a negative width as a point target", () => {
  assert.equal(prepareHumanTimingAimed(-0.1)(0.5), prepareHumanTimingAimed(0)(0.5));
});
