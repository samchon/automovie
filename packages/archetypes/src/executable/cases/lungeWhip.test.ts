import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeLungeWhip } from "../../models/animals/equine/AutoMovieArchetypeLungeWhip";
import { AutoMovieArchetypeFrame } from "../../models/core/AutoMovieArchetypeFrame";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";

describe("a lunge whip", (): void => {
  const whip = requireArchetypeFixture(AutoMovieArchetypeLungeWhip.create());
  const span = (part: string, along: "x" | "y" | "z") =>
    spanArchetypeParts(whip, [part], readArchetypeDirection(whip, along));

  test("grips the handle's surface at its middle, the line up the shaft and the hand in front", (): void => {
    const grip = whip.affordance("grip");
    const [low, high] = span("handle", "y");
    const front: number = span("handle", "z")[1];
    assert.equal(grip.kind, "handle");
    assert.ok(Math.abs(low) <= 1e-12, `butt at ${low}`);
    assert.ok(Math.abs(grip.frame.translation.x) <= 1e-12);
    assert.ok(Math.abs(grip.frame.translation.y - high / 2) <= 1e-12);
    assert.ok(Math.abs(grip.frame.translation.z - front) <= 1e-12);
    assert.ok(
      Math.abs(AutoMovieArchetypeFrame.axis(grip.frame, "x").y - 1) <= 1e-12,
    );
    assert.ok(
      Math.abs(AutoMovieArchetypeFrame.axis(grip.frame, "y").z + 1) <= 1e-12,
    );
  });

  test("builds the handle and stock as one upright shaft", (): void => {
    assert.ok(Math.abs(span("stock", "y")[0] - span("handle", "y")[1]) <= 1e-12);
  });

  test("builds the same whip every time", (): void => {
    const again = requireArchetypeFixture(AutoMovieArchetypeLungeWhip.create());
    assert.deepEqual(again.parts, whip.parts);
    assert.deepEqual(again.affordances, whip.affordances);
  });
});
