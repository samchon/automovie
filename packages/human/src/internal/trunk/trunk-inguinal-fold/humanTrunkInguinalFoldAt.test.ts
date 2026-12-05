import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_TRUNK_INGUINAL_FOLD_DECAY } from "./HUMAN_TRUNK_INGUINAL_FOLD_DECAY";
import { HUMAN_TRUNK_INGUINAL_FOLD_PULL } from "./HUMAN_TRUNK_INGUINAL_FOLD_PULL";
import { humanTrunkInguinalFoldAt } from "./humanTrunkInguinalFoldAt";

/**
 * The fold's distance across: the distance past the flat core, softened by
 * `soft` into a smooth maximum with zero, `(hypot(away, soft) + away) / 2`.
 */
function across(z: number, soft: number, up: number): number {
  const away: number = Math.hypot(z, soft) - soft - up;
  return (Math.hypot(away, soft) + away) / 2;
}

test("Inguinal fold pulls its share of the front depth, softened at the core", () => {
  const soft: number = 4;
  const value: number = humanTrunkInguinalFoldAt(0, 50, soft, [80, 110])(0)[0];
  const expected: number =
    HUMAN_TRUNK_INGUINAL_FOLD_PULL * 50 * Math.exp(-across(0, soft, 0) / HUMAN_TRUNK_INGUINAL_FOLD_DECAY);
  assert.ok(Math.abs(value - expected) < 1e-12);
  assert.ok(Math.abs(across(0, soft, 0) - soft / 2) < 1e-15);
});

test("Inguinal fold decays across by its length once past the soft core", () => {
  const fold = humanTrunkInguinalFoldAt(0, 50, 0.01, [80, 110]);
  const near: number = fold(20)[0];
  const far: number = fold(20 + HUMAN_TRUNK_INGUINAL_FOLD_DECAY)[0];
  assert.ok(Math.abs(far / near - Math.exp(-1)) < 1e-3);
});

test("Inguinal fold's flat core widens with height at 45 degrees", () => {
  // Up a height h the pull across holds until about h off the midline.
  const soft: number = 0.01;
  const fold = humanTrunkInguinalFoldAt(15, 50, soft, [80, 110]);
  const centre: number = fold(0)[0];
  assert.ok(Math.abs(fold(10)[0] - centre) < 1e-2);
  assert.ok(fold(25)[0] < centre * 0.8);
  assert.ok(
    Math.abs(centre - HUMAN_TRUNK_INGUINAL_FOLD_PULL * 50 * Math.exp(-15 / HUMAN_TRUNK_INGUINAL_FOLD_DECAY)) <
      1e-3,
  );
});

test("Inguinal fold ends at its window", () => {
  const fold = humanTrunkInguinalFoldAt(0, 50, 4, [80, 110]);
  assert.equal(fold(110)[0], 0);
});
