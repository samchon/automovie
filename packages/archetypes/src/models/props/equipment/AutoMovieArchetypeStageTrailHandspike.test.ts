import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeStageTrailHandspike } from "./AutoMovieArchetypeStageTrailHandspike";

describe("AutoMovieArchetypeStageTrailHandspike", (): void => {
  test("shares the handspike's weight among positive part masses under its scene id", (): void => {
    const handspike = requireArchetypeFixture(AutoMovieArchetypeStageTrailHandspike.create({ id: "battery/handspike" }, 1));
    const parts: [string, number][] = Object.entries(handspike.masses);
    assert.ok(parts.length > 0);
    for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
    const whole: number = parts.reduce((sum: number, [, mass]: [string, number]): number => sum + mass, 0);
    assert.ok(Math.abs(whole - handspike.body.mass) <= 1e-12, `${whole} is not ${handspike.body.mass}`);
    assert.equal(handspike.id, "battery/handspike");
  });
});
