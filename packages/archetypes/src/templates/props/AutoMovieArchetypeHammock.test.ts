import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeHammock } from "./AutoMovieArchetypeHammock";

test("declares a swinging hammock between posts with spreader bars, ropes and top site", () => {
  const part = AutoMovieArchetypeHammock.part();
  assert.equal(part.type, "assembly");
  assert.equal(part.base, "rig");
  assert.equal(part.totalKg, AutoMovieArchetypeHammock.REFERENCE.mass);
  assert.ok(part.uses.leftPost && part.uses.rightPost && part.uses.cradle);
  assert.equal(part.joins.hanger?.type, "hinge");
  assert.ok(part.controls?.hanger && part.sites?.top);
  assert.equal(part.controls?.load, undefined);
});

test("adds load morph control when laden sag is specified", () => {
  const laden = AutoMovieArchetypeHammock.part({ laden: 0.42, kg: 12 });
  assert.equal(laden.totalKg, 12);
  assert.ok(laden.controls?.hanger && laden.controls.load);
});
