import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeGroomingBrush } from "../../models/animals/equid/AutoMovieArchetypeGroomingBrush";
import { AutoMovieArchetypeHalter } from "../../models/animals/equid/AutoMovieArchetypeHalter";
import { AutoMovieArchetypeHobble } from "../../models/animals/equid/AutoMovieArchetypeHobble";
import { AutoMovieArchetypeLungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";
import { assertDetailNear } from "../test/archetypes/assertDetailNear";

const loops = ["crown", "noseband"].flatMap((loop) =>
  ["dorsal", "ventral", "left", "right"].map((side) => `${loop}-${side}`));

test("high detail folds the straps of a halter that opens at its buckle, in either form of the call", (): void => {
  const head = AutoMovieArchetypeHalter.REFERENCE;
  const drawn = assertDetailNear((options) => AutoMovieArchetypeHalter.create({ ...head, ...options }),
    [...loops, "cheek-left", "cheek-right", "buckle"], 0.003, [{ open: [60] }, { open: [120] }]);
  const buckle = drawn("buckle");
  const { length, width, thickness } = AutoMovieArchetypeHalter.BUILD.buckle;
  const spans = (["x", "y", "z"] as const).map((axis) => {
    const values = buckle.map((point) => point[axis]);
    return Math.max(...values) - Math.min(...values);
  }).sort((a, b) => a - b);
  for (const [i, size] of [length, width, thickness].sort((a, b) => a - b).entries())
    assert.ok(Math.abs(spans[i]! - size) < 1e-9);
  assert.deepEqual(AutoMovieArchetypeHalter.create(head, { detail: "high" }).drawings,
    AutoMovieArchetypeHalter.create({ ...head, detail: "high" }).drawings);
});

test("high detail pads the cuffs of a hobble and leaves their bore open, in either form of the call", (): void => {
  const { cannon, strap } = AutoMovieArchetypeHobble.REFERENCE;
  const drawn = assertDetailNear((options) => AutoMovieArchetypeHobble.create({ cannon, strap, ...options }),
    ["leftCuff", "rightCuff"], 0.003);
  assert.ok(drawn("leftCuff").every(({ x, z }) => Math.hypot(x - strap / 2, z) > cannon - 0.001));
  for (const [name, offset] of [["leftCuff", strap / 2], ["rightCuff", -strap / 2]] as const) {
    const radii = drawn(name).map(({ x, z }) => Math.hypot(x - offset, z));
    assert.ok(Math.abs(Math.min(...radii) - cannon) < 1e-9);
    assert.ok(Math.abs(Math.max(...radii) - cannon - AutoMovieArchetypeHobble.BUILD.thickness) < 1e-9);
  }
  assert.deepEqual(AutoMovieArchetypeHobble.create(cannon, { strap, detail: "high" }).drawings,
    AutoMovieArchetypeHobble.create({ cannon, strap, detail: "high" }).drawings);
});

test("high detail binds the handle of a lunge whip whose lash unfolds", (): void => {
  const drawn = assertDetailNear((options) => AutoMovieArchetypeLungeWhip.create(options),
    ["handle", "stock", "lash", "lashEnd", "popper"], 0.004,
    [{ lash: [90] }, { lash: [180], lashEnd: [180], popper: [180] }]);
  const { shaft, handle, handleRadius, stockRadius } = AutoMovieArchetypeLungeWhip.BUILD;
  // The two edges of the wrap at the middle bracket the declared hand contact.
  const edges = drawn("handle").filter(({ x, z }) => Math.abs(Math.hypot(x, z) - handleRadius) < 1e-9);
  for (const share of [0.492, 0.512]) assert.ok(edges.some(({ y }) => Math.abs(y - share * handle) < 1e-9));
  const tip = drawn("stock").filter(({ y }) => Math.abs(y - shaft) < 1e-9);
  assert.ok(Math.abs(Math.max(...tip.map(({ x, z }) => Math.hypot(x, z))) - 0.8 * stockRadius) < 1e-9);
});

test("high detail parts the bristles of a grooming brush into rows of tufts under a rounded back", (): void => {
  const drawn = assertDetailNear((options) => AutoMovieArchetypeGroomingBrush.create(
    { ...AutoMovieArchetypeGroomingBrush.REFERENCE, model: "specimen", length: 0.2, width: 0.09, bristle: 0.02, ...options }),
  ["bristles", "back"], 0.012);
  const bristles = drawn("bristles");
  const rows = new Set(bristles.filter(({ y }) => Math.abs(y) < 1e-9)
    .map(({ z }) => Math.floor((z / 0.2 + 0.5) * 12)));
  assert.deepEqual([...rows].sort((a, b) => a - b), Array.from({ length: 12 }, (_, i) => i));
  assert.ok(Math.abs(Math.max(...bristles.map(({ y }) => y)) - 0.02) < 1e-9);
});
