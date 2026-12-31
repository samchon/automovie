import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeCompactMirror } from "./AutoMovieArchetypeCompactMirror";

test("declares a hinged clamshell compact mirror with optional powder worn channel", () => {
  const plain = AutoMovieArchetypeCompactMirror.part();
  assert.equal(plain.type, "assembly");
  assert.equal(plain.totalKg, AutoMovieArchetypeCompactMirror.REFERENCE.clamshellCompact.mass);
  assert.ok(plain.joins.lidHinge && plain.controls?.lidHinge);
  assert.ok(plain.sites?.baseGrip && plain.sites.pan && plain.sites.face && plain.sites.lidTab);
  assert.equal(plain.controls?.worn, undefined);

  const powdered = AutoMovieArchetypeCompactMirror.part({
    powder: { r: 0.8, g: 0.6, b: 0.5 },
  });
  assert.ok(powdered.controls?.worn);
});

test("declares a handled vanity mirror with face and grip sites", () => {
  const mirror = AutoMovieArchetypeCompactMirror.part({ kind: "handMirror" });
  assert.equal(mirror.totalKg, AutoMovieArchetypeCompactMirror.REFERENCE.handMirror.mass);
  assert.ok(mirror.uses.frame && mirror.uses.back && mirror.uses.glass && mirror.uses.handle);
  assert.ok(mirror.sites?.face && mirror.sites.grip);
});
