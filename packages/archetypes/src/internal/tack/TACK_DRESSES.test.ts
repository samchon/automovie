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
  assertDetailNear((options) => AutoMovieArchetypeHalter.create({ ...head, ...options }),
    [...loops, "cheek-left", "cheek-right", "buckle"], 0.003, [{ open: [60] }, { open: [120] }]);
  assert.deepEqual(AutoMovieArchetypeHalter.create(head, { detail: "high" }).drawings,
    AutoMovieArchetypeHalter.create({ ...head, detail: "high" }).drawings);
});

test("high detail pads the cuffs of a hobble and leaves their bore open, in either form of the call", (): void => {
  const { cannon, strap } = AutoMovieArchetypeHobble.REFERENCE;
  const drawn = assertDetailNear((options) => AutoMovieArchetypeHobble.create({ cannon, strap, ...options }),
    ["leftCuff", "rightCuff"], 0.003);
  assert.ok(drawn("leftCuff").every(({ x, z }) => Math.hypot(x - strap / 2, z) > cannon - 0.001));
  assert.deepEqual(AutoMovieArchetypeHobble.create(cannon, { strap, detail: "high" }).drawings,
    AutoMovieArchetypeHobble.create({ cannon, strap, detail: "high" }).drawings);
});

test("high detail binds the handle of a lunge whip whose lash unfolds", (): void => {
  assertDetailNear((options) => AutoMovieArchetypeLungeWhip.create(options),
    ["handle", "stock", "lash", "lashEnd", "popper"], 0.004,
    [{ lash: [90] }, { lash: [180], lashEnd: [180], popper: [180] }]);
});

test("high detail parts the bristles of a grooming brush into rows of tufts under a rounded back", (): void => {
  assertDetailNear((options) => AutoMovieArchetypeGroomingBrush.create(
    { ...AutoMovieArchetypeGroomingBrush.REFERENCE, model: "specimen", length: 0.2, width: 0.09, bristle: 0.02, ...options }),
  ["bristles", "back"], 0.012);
});
