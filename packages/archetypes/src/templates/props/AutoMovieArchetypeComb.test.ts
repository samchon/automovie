import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeComb } from "./AutoMovieArchetypeComb";

test("declares a pocket comb with eased spine, repeated tooth finish and grip/face sites", () => {
  const part = AutoMovieArchetypeComb.part();
  assert.equal(part.type, "assembly");
  assert.equal(part.base, "rig");
  assert.equal(part.totalKg, AutoMovieArchetypeComb.REFERENCE.mass);
  assert.ok(part.uses.spine && part.uses.teeth && part.sites?.face && part.sites.grip);
  const teeth = part.uses.teeth.part;
  assert.ok(teeth && typeof teeth === "object" && "type" in teeth && teeth.type === "leaf");
  assert.equal(teeth.drawing?.type, "finish");
});

test("uses stock density when authored teeth count omits explicit kg", () => {
  const part = AutoMovieArchetypeComb.part({ teeth: 24, toothGap: 0.5 });
  assert.equal(part.totalKg, undefined);
  const teeth = part.uses.teeth?.part;
  assert.ok(teeth && typeof teeth === "object" && "type" in teeth && teeth.type === "leaf");
  assert.equal(teeth.element.weight.type, "density");
  assert.ok("stock" in teeth.element.weight && teeth.element.weight.stock?.count === 24);
});
