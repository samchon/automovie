import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeBird } from "./AutoMovieArchetypeBird";

test("bird retains mirrored wings, a forward bill and its authored mass", () => {
  const fixture = openPartFixture({ bird: AutoMovieArchetypeBird.part({ length: 0.3, span: 0.67 }) });
  try {
    const left = fixture.port("bird", "leftWingTip").at;
    const right = fixture.port("bird", "rightWingTip").at;
    assert.ok(left[0] > 0 && Math.abs(left[0] + right[0]) <= 1e-9);
    assert.ok(fixture.port("bird", "billTip").at[2] > 0);
    assert.ok(Math.abs(fixture.weigh("bird").mass - 0.35) <= 1e-6);
  } finally {
    fixture.close();
  }
});

test("bird build path preserves authored bone lengths and named wing/leg parts", () => {
  const built = AutoMovieArchetypeBird.part({
    length: 0.2,
    span: 0.36,
    massKg: 0.09,
    build: { boneLength: 0.2, humerus: 0.03, ulna: 0.036, tibiotarsus: 0.04, tarsometatarsus: 0.025, middleToe: 0.02, tailRoot: 0.3, tibiaHidden: 0.4 },
  });
  assert.equal(built.totalKg, 0.09);
  assert.ok(built.uses["left-arm-wing"] !== undefined);
  assert.ok(built.uses["left-hand-wing"] !== undefined);
  assert.ok(built.uses["left-tarsometatarsus"] !== undefined);
  assert.equal(built.joins.leftKnee?.type, "ball");
  assert.equal(built.joins.leftHock?.type, "ball");
  for (const [side, z] of [["left", -1], ["right", 1]] as const) {
    const hand = built.uses[side + "-hand-wing"]!.part;
    assert.ok(hand.type === "leaf");
    const base = hand.ports.base?.frame;
    assert.ok(base && "out" in base);
    assert.deepEqual(base.out, [0, 0, z]);
  }
});
