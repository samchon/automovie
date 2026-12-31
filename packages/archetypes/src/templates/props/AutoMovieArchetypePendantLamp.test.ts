import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";

test("declares a pendant lamp with orthogonal swing hinges, controls and hook/grip/light sites", () => {
  const lamp = AutoMovieArchetypePendantLamp.part({ sway: 30 });
  assert.equal(lamp.type, "assembly");
  assert.equal(lamp.base, "rig");
  assert.equal(lamp.totalKg, AutoMovieArchetypePendantLamp.SIZES.mass);
  assert.equal(lamp.joins.swing?.type, "hinge");
  assert.equal(lamp.joins.swingSide?.type, "hinge");
  assert.ok(lamp.controls?.swing && lamp.controls.swingSide);
  assert.ok(lamp.ports?.base && lamp.sites?.hook && lamp.sites.grip && lamp.sites.light);
});
