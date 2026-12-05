import { assert, test } from "../../../../../../test/src/support/unit";
import { HUMAN_SPINAL_PROFILE_DEPTH } from "./HUMAN_SPINAL_PROFILE_DEPTH";
import { HUMAN_SPINAL_PROFILE_PLATEAU } from "./HUMAN_SPINAL_PROFILE_PLATEAU";
import { HUMAN_SPINAL_PROFILE_RADIUS } from "./HUMAN_SPINAL_PROFILE_RADIUS";
import { humanSpinalProfileHeight } from "./humanSpinalProfileHeight";

test("Spinal furrow is its full depth along its middle plateau", () => {
  const half: number = 200;
  for (const v of [0, 50, -50])
    assert.equal(humanSpinalProfileHeight(0, v, half), -HUMAN_SPINAL_PROFILE_DEPTH);
});

test("Spinal furrow's plateau ends where the raised bump falls to one", () => {
  // (1 - r^2)^3 P = 1 at r^2 = 1 - P^(-1/3).
  const half: number = 200;
  const r: number = Math.sqrt(1 - HUMAN_SPINAL_PROFILE_PLATEAU ** (-1 / 3));
  const inside: number = humanSpinalProfileHeight(0, 0.99 * r * half, half);
  const outside: number = humanSpinalProfileHeight(0, 1.01 * r * half, half);
  assert.equal(inside, -HUMAN_SPINAL_PROFILE_DEPTH);
  assert.ok(outside > -HUMAN_SPINAL_PROFILE_DEPTH);
});

test("Spinal furrow vanishes at its radius across and its ends along", () => {
  assert.equal(humanSpinalProfileHeight(HUMAN_SPINAL_PROFILE_RADIUS, 0, 200), -0);
  assert.equal(humanSpinalProfileHeight(-HUMAN_SPINAL_PROFILE_RADIUS - 5, 0, 200), -0);
  assert.equal(humanSpinalProfileHeight(0, 200, 200), -0);
});

test("Spinal furrow's cross profile is the cubed bump", () => {
  const u: number = HUMAN_SPINAL_PROFILE_RADIUS / 2;
  assert.ok(
    Math.abs(humanSpinalProfileHeight(u, 0, 200) + HUMAN_SPINAL_PROFILE_DEPTH * 0.75 ** 3) <
      1e-15,
  );
  assert.equal(humanSpinalProfileHeight(u, 0, 200), humanSpinalProfileHeight(-u, 0, 200));
});
