import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePotteryWheel } from "./AutoMovieArchetypePotteryWheel";

test("declares a potter's wheel with endless head hinge and raise clay wall morph", () => {
  const wheel = AutoMovieArchetypePotteryWheel.part();
  assert.equal(wheel.type, "assembly");
  assert.equal(wheel.base, "rig");
  assert.equal(wheel.totalKg, AutoMovieArchetypePotteryWheel.REFERENCE.mass);
  assert.equal(wheel.joins.head?.type, "hinge");
  assert.equal(wheel.joins.head.range, "endless");
  assert.ok(wheel.controls?.head && wheel.controls.raise);
  assert.ok(wheel.sites?.head && wheel.sites.mark && wheel.sites.outside && wheel.sites.inside);
});
