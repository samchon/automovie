import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeFood } from "./AutoMovieArchetypeFood";

test("declares a bread loaf in two halves with tear slide and grip/bite sites", () => {
  const bread = AutoMovieArchetypeFood.part({ colors: { bread: "#c98b52" }, kg: 0.25 });
  assert.equal(bread.type, "assembly");
  assert.equal(bread.totalKg, 0.25);
  assert.equal(bread.joins.tear?.type, "slide");
  assert.ok(bread.controls?.tear);
  assert.ok(bread.sites?.grip && bread.sites.supportGrip && bread.sites.tearGrip && bread.sites.bite);
});

test("declares apple portions and drumstick with grip and bite sites", () => {
  const apple = AutoMovieArchetypeFood.part({ kind: "apple", model: "large" });
  assert.equal(apple.totalKg, AutoMovieArchetypeFood.MODELS.apple.large.mass);
  assert.ok(apple.uses.flesh && apple.uses.stalk && apple.sites?.grip && apple.sites.bite);

  const drumstick = AutoMovieArchetypeFood.part({ kind: "drumstick" });
  assert.equal(drumstick.totalKg, 0.13);
  assert.ok(drumstick.uses.meat && drumstick.uses.knuckle && drumstick.sites?.grip && drumstick.sites.bite);
});
